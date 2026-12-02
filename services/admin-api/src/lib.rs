mod auth;
pub mod config;
mod error;
mod models;
mod routes;
mod supabase;
mod validation;

use axum::{
    Json, Router,
    http::{HeaderValue, Method, header},
    routing::{delete, get, post},
};
use serde_json::{Value, json};
use tower_http::{cors::CorsLayer, limit::RequestBodyLimitLayer};

use config::Config;
use supabase::SupabaseClient;

#[derive(Clone)]
pub struct AppState {
    config: Config,
    supabase: SupabaseClient,
}

pub fn app(config: Config) -> Result<Router, String> {
    let allowed_origin = HeaderValue::from_str(&config.web_origin)
        .map_err(|_| "ADMIN_WEB_ORIGIN must be a valid origin".to_owned())?;
    let cors = CorsLayer::new()
        .allow_origin(allowed_origin)
        .allow_methods([Method::GET, Method::POST, Method::DELETE])
        .allow_headers([header::CONTENT_TYPE])
        .allow_credentials(true);
    let state = AppState {
        supabase: SupabaseClient::new(&config)?,
        config,
    };

    Ok(Router::new()
        .route("/api/v1/health", get(health))
        .route("/api/v1/auth/staff/login", post(routes::login))
        .route("/api/v1/auth/staff/session", get(routes::session))
        .route("/api/v1/auth/staff/signout", post(routes::signout))
        .route(
            "/api/v1/admin/products",
            get(routes::list_products).post(routes::create_product),
        )
        .route(
            "/api/v1/admin/product-media/{product_id}/{media_id}",
            post(routes::upload_media),
        )
        .route("/api/v1/admin/product-media", delete(routes::remove_media))
        .layer(RequestBodyLimitLayer::new(validation::MAX_IMAGE_BYTES))
        .layer(cors)
        .with_state(state))
}

async fn health() -> Json<Value> {
    Json(json!({ "status": "ok", "service": "admin-api" }))
}

#[cfg(test)]
mod tests {
    use axum::{
        body::Body,
        http::{Request, StatusCode},
    };
    use http_body_util::BodyExt;
    use tower::ServiceExt;

    use super::*;

    fn test_config() -> Config {
        Config {
            bind_address: "127.0.0.1:4001".parse().expect("valid address"),
            web_origin: "http://localhost:4000".to_owned(),
            web_url: "http://localhost:4000".to_owned(),
            supabase_url: "https://example.supabase.co".to_owned(),
            supabase_publishable_key: "test-key".to_owned(),
            secure_cookies: false,
        }
    }

    #[tokio::test]
    async fn health_endpoint_identifies_the_admin_api() {
        let response = app(test_config())
            .expect("router")
            .oneshot(
                Request::builder()
                    .uri("/api/v1/health")
                    .body(Body::empty())
                    .expect("request"),
            )
            .await
            .expect("response");

        assert_eq!(response.status(), StatusCode::OK);
        let body = response
            .into_body()
            .collect()
            .await
            .expect("body")
            .to_bytes();
        assert_eq!(
            serde_json::from_slice::<Value>(&body).expect("json"),
            json!({ "status": "ok", "service": "admin-api" })
        );
    }

    #[tokio::test]
    async fn unknown_routes_return_not_found() {
        let response = app(test_config())
            .expect("router")
            .oneshot(
                Request::builder()
                    .uri("/api/health")
                    .body(Body::empty())
                    .expect("request"),
            )
            .await
            .expect("response");

        assert_eq!(response.status(), StatusCode::NOT_FOUND);
    }

    #[tokio::test]
    async fn login_rejects_requests_without_the_configured_origin() {
        let response = app(test_config())
            .expect("router")
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/auth/staff/login")
                    .header("content-type", "application/json")
                    .body(Body::from(
                        r#"{"email":"owner@example.com","password":"password"}"#,
                    ))
                    .expect("request"),
            )
            .await
            .expect("response");

        assert_eq!(response.status(), StatusCode::FORBIDDEN);
    }

    #[tokio::test]
    async fn session_requires_an_http_only_admin_session() {
        let response = app(test_config())
            .expect("router")
            .oneshot(
                Request::builder()
                    .uri("/api/v1/auth/staff/session")
                    .body(Body::empty())
                    .expect("request"),
            )
            .await
            .expect("response");

        assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
    }
}
