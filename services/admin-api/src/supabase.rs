use axum::http::StatusCode;
use bytes::Bytes;
use reqwest::{Client, Response};
use serde::de::DeserializeOwned;
use serde_json::{Value, json};

use crate::{
    config::Config,
    models::{AuthTokens, AuthUser, ProductRow, StaffProfile, VariantRow},
};

#[derive(Clone)]
pub struct SupabaseClient {
    http: Client,
    base_url: String,
    publishable_key: String,
}

#[derive(Debug)]
pub struct SupabaseError {
    pub status: StatusCode,
    pub database_code: Option<String>,
}

impl SupabaseClient {
    pub fn new(config: &Config) -> Result<Self, String> {
        let http = Client::builder()
            .https_only(config.supabase_url.starts_with("https://"))
            .build()
            .map_err(|_| "Unable to initialize the Supabase client".to_owned())?;

        Ok(Self {
            http,
            base_url: config.supabase_url.clone(),
            publishable_key: config.supabase_publishable_key.clone(),
        })
    }

    pub async fn sign_in(&self, email: &str, password: &str) -> Result<AuthTokens, SupabaseError> {
        let response = self
            .http
            .post(format!(
                "{}/auth/v1/token?grant_type=password",
                self.base_url
            ))
            .header("apikey", &self.publishable_key)
            .json(&json!({ "email": email, "password": password }))
            .send()
            .await
            .map_err(|_| upstream_unavailable())?;

        decode(response).await
    }

    pub async fn refresh(&self, refresh_token: &str) -> Result<AuthTokens, SupabaseError> {
        let response = self
            .http
            .post(format!(
                "{}/auth/v1/token?grant_type=refresh_token",
                self.base_url
            ))
            .header("apikey", &self.publishable_key)
            .json(&json!({ "refresh_token": refresh_token }))
            .send()
            .await
            .map_err(|_| upstream_unavailable())?;

        decode(response).await
    }

    pub async fn user(&self, access_token: &str) -> Result<AuthUser, SupabaseError> {
        let response = self
            .http
            .get(format!("{}/auth/v1/user", self.base_url))
            .header("apikey", &self.publishable_key)
            .bearer_auth(access_token)
            .send()
            .await
            .map_err(|_| upstream_unavailable())?;

        decode(response).await
    }

    pub async fn sign_out(&self, access_token: &str) {
        let _ = self
            .http
            .post(format!("{}/auth/v1/logout", self.base_url))
            .header("apikey", &self.publishable_key)
            .bearer_auth(access_token)
            .send()
            .await;
    }

    pub async fn staff_profile(
        &self,
        access_token: &str,
        user_id: &str,
    ) -> Result<Option<StaffProfile>, SupabaseError> {
        let response = self
            .authenticated_get("/rest/v1/staff_profiles", access_token)
            .query(&[
                ("select", "user_id,display_name,role,status".to_owned()),
                ("user_id", format!("eq.{user_id}")),
                ("limit", "1".to_owned()),
            ])
            .send()
            .await
            .map_err(|_| upstream_unavailable())?;
        let mut profiles: Vec<StaffProfile> = decode(response).await?;
        Ok(profiles.pop())
    }

    pub async fn products(&self, access_token: &str) -> Result<Vec<ProductRow>, SupabaseError> {
        let response = self
            .authenticated_get("/rest/v1/products", access_token)
            .query(&[
                ("select", "id,product_code,internal_name,status,updated_at"),
                ("deleted_at", "is.null"),
                ("order", "updated_at.desc"),
            ])
            .send()
            .await
            .map_err(|_| upstream_unavailable())?;
        decode(response).await
    }

    pub async fn variants(&self, access_token: &str) -> Result<Vec<VariantRow>, SupabaseError> {
        let response = self
            .authenticated_get("/rest/v1/product_variants", access_token)
            .query(&[
                ("select", "product_id,sku,price_amount,currency"),
                ("order", "created_at.asc"),
            ])
            .send()
            .await
            .map_err(|_| upstream_unavailable())?;
        decode(response).await
    }

    pub async fn create_product(
        &self,
        access_token: &str,
        payload: Value,
    ) -> Result<String, SupabaseError> {
        let response = self
            .http
            .post(format!(
                "{}/rest/v1/rpc/admin_create_product",
                self.base_url
            ))
            .header("apikey", &self.publishable_key)
            .bearer_auth(access_token)
            .json(&payload)
            .send()
            .await
            .map_err(|_| upstream_unavailable())?;
        decode(response).await
    }

    pub async fn upload_product_media(
        &self,
        access_token: &str,
        storage_path: &str,
        content_type: &str,
        body: Bytes,
    ) -> Result<(), SupabaseError> {
        let response = self
            .http
            .post(format!(
                "{}/storage/v1/object/product-media/{storage_path}",
                self.base_url
            ))
            .header("apikey", &self.publishable_key)
            .bearer_auth(access_token)
            .header("content-type", content_type)
            .header("cache-control", "max-age=31536000")
            .header("x-upsert", "false")
            .body(body)
            .send()
            .await
            .map_err(|_| upstream_unavailable())?;

        ensure_success(response).await
    }

    pub async fn remove_product_media(
        &self,
        access_token: &str,
        storage_paths: &[String],
    ) -> Result<(), SupabaseError> {
        let response = self
            .http
            .delete(format!("{}/storage/v1/object/product-media", self.base_url))
            .header("apikey", &self.publishable_key)
            .bearer_auth(access_token)
            .json(&json!({ "prefixes": storage_paths }))
            .send()
            .await
            .map_err(|_| upstream_unavailable())?;

        ensure_success(response).await
    }

    fn authenticated_get(&self, path: &str, access_token: &str) -> reqwest::RequestBuilder {
        self.http
            .get(format!("{}{path}", self.base_url))
            .header("apikey", &self.publishable_key)
            .bearer_auth(access_token)
    }
}

async fn decode<T: DeserializeOwned>(response: Response) -> Result<T, SupabaseError> {
    let status = response.status();
    let body = response.text().await.map_err(|_| upstream_unavailable())?;
    if !status.is_success() {
        return Err(upstream_error(status, &body));
    }

    serde_json::from_str(&body).map_err(|_| upstream_unavailable())
}

async fn ensure_success(response: Response) -> Result<(), SupabaseError> {
    let status = response.status();
    if status.is_success() {
        return Ok(());
    }
    let body = response.text().await.unwrap_or_default();
    Err(upstream_error(status, &body))
}

fn upstream_error(status: reqwest::StatusCode, body: &str) -> SupabaseError {
    let database_code = serde_json::from_str::<Value>(body)
        .ok()
        .and_then(|value| value.get("code")?.as_str().map(str::to_owned));
    SupabaseError {
        status: StatusCode::from_u16(status.as_u16()).unwrap_or(StatusCode::BAD_GATEWAY),
        database_code,
    }
}

fn upstream_unavailable() -> SupabaseError {
    SupabaseError {
        status: StatusCode::BAD_GATEWAY,
        database_code: None,
    }
}
