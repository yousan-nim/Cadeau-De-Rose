use std::{collections::HashMap, io::Cursor};

use axum::{
    Json,
    body::Bytes,
    extract::{Path, State},
    http::{HeaderMap, StatusCode, header},
    response::{IntoResponse, Redirect, Response},
};
use axum_extra::extract::CookieJar;
use image::{ImageFormat, ImageReader};
use serde::Deserialize;
use serde_json::json;
use uuid::Uuid;

use crate::{
    AppState,
    auth::{
        can_manage_products, clear_session_cookies, map_auth_error, require_origin, require_staff,
        session_for_access_token, set_session_cookies,
    },
    error::ApiError,
    models::{
        AdminProductListItem, CreateProductInput, RemoveMediaInput, StaffProfileResponse,
        UploadedMedia,
    },
    validation::{MAX_IMAGE_BYTES, extension_for_mime, validate_product},
};

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct LoginInput {
    email: String,
    password: String,
}

pub async fn login(
    State(state): State<AppState>,
    jar: CookieJar,
    headers: HeaderMap,
    Json(input): Json<LoginInput>,
) -> Result<impl IntoResponse, ApiError> {
    require_origin(&headers, &state)?;
    let email = input.email.trim().to_lowercase();
    if email.len() > 254
        || !email.contains('@')
        || input.password.len() < 6
        || input.password.len() > 128
    {
        return Err(ApiError::validation("กรุณาตรวจสอบอีเมลและรหัสผ่าน"));
    }

    let tokens = state
        .supabase
        .sign_in(&email, &input.password)
        .await
        .map_err(|error| map_auth_error(error.status))?;
    let session = match session_for_access_token(&tokens.access_token, &state).await {
        Ok(session) => session,
        Err(error) => {
            state.supabase.sign_out(&tokens.access_token).await;
            return Err(error);
        }
    };
    debug_assert_eq!(tokens.user.id, session.profile.user_id);
    let jar = set_session_cookies(jar, &tokens, state.config.secure_cookies);
    let profile = StaffProfileResponse::from(session.profile);

    Ok((jar, Json(json!({ "data": profile }))))
}

pub async fn session(
    State(state): State<AppState>,
    jar: CookieJar,
) -> Result<impl IntoResponse, ApiError> {
    let (jar, session) = require_staff(jar, &state).await?;
    let profile = StaffProfileResponse::from(session.profile);
    Ok((jar, Json(json!({ "data": profile }))))
}

pub async fn signout(
    State(state): State<AppState>,
    jar: CookieJar,
    headers: HeaderMap,
) -> Result<impl IntoResponse, ApiError> {
    require_origin(&headers, &state)?;
    if let Ok((_, session)) = require_staff(jar.clone(), &state).await {
        state.supabase.sign_out(&session.access_token).await;
    }
    let jar = clear_session_cookies(jar, state.config.secure_cookies);
    let destination = format!("{}/admin/login", state.config.web_url.trim_end_matches('/'));
    Ok((jar, Redirect::to(&destination)))
}

pub async fn list_products(
    State(state): State<AppState>,
    jar: CookieJar,
) -> Result<impl IntoResponse, ApiError> {
    let (jar, session) = require_staff(jar, &state).await?;
    let products = state
        .supabase
        .products(&session.access_token)
        .await
        .map_err(|_| ApiError::internal())?;
    let variants = state
        .supabase
        .variants(&session.access_token)
        .await
        .map_err(|_| ApiError::internal())?;
    let mut first_variant = HashMap::new();
    for variant in variants {
        first_variant
            .entry(variant.product_id.clone())
            .or_insert(variant);
    }
    let products = products
        .into_iter()
        .filter_map(|product| {
            let variant = first_variant.remove(&product.id)?;
            Some(AdminProductListItem {
                id: product.id,
                product_code: product.product_code,
                internal_name: product.internal_name,
                status: product.status,
                sku: variant.sku,
                price_amount: variant.price_amount,
                currency: variant.currency,
                updated_at: product.updated_at,
            })
        })
        .collect::<Vec<_>>();

    Ok((jar, Json(json!({ "data": products }))))
}

pub async fn create_product(
    State(state): State<AppState>,
    jar: CookieJar,
    headers: HeaderMap,
    Json(input): Json<CreateProductInput>,
) -> Result<Response, ApiError> {
    require_origin(&headers, &state)?;
    let (jar, session) = require_staff(jar, &state).await?;
    if !can_manage_products(&session.profile) {
        return Err(ApiError::forbidden("บัญชีนี้ไม่มีสิทธิ์เพิ่มสินค้า"));
    }
    let price_amount = validate_product(&input)?;
    let storage_paths = input
        .media
        .iter()
        .map(|media| media.storage_path.clone())
        .collect::<Vec<_>>();
    let payload = json!({
        "p_product_id": input.product_id,
        "p_product_code": input.product_code,
        "p_internal_name": input.internal_name,
        "p_product_type": input.product_type,
        "p_status": input.status,
        "p_sku": input.sku,
        "p_price_amount": price_amount,
        "p_thai_name": input.thai.name,
        "p_thai_slug": input.thai.slug,
        "p_thai_short_description": input.thai.short_description,
        "p_thai_description": input.thai.description,
        "p_english_name": input.english.name,
        "p_english_slug": input.english.slug,
        "p_english_short_description": input.english.short_description,
        "p_english_description": input.english.description,
        "p_media": input.media,
    });

    match state
        .supabase
        .create_product(&session.access_token, payload)
        .await
    {
        Ok(product_id) => Ok((
            jar,
            (
                StatusCode::CREATED,
                Json(json!({ "data": { "productId": product_id } })),
            ),
        )
            .into_response()),
        Err(error) => {
            if !storage_paths.is_empty() {
                let _ = state
                    .supabase
                    .remove_product_media(&session.access_token, &storage_paths)
                    .await;
            }
            if error.database_code.as_deref() == Some("23505") {
                Err(ApiError::conflict("รหัสสินค้า, SKU หรือ slug นี้ถูกใช้งานแล้ว"))
            } else {
                Err(ApiError::internal())
            }
        }
    }
}

pub async fn upload_media(
    State(state): State<AppState>,
    jar: CookieJar,
    headers: HeaderMap,
    Path((product_id, media_id)): Path<(String, String)>,
    body: Bytes,
) -> Result<impl IntoResponse, ApiError> {
    require_origin(&headers, &state)?;
    let (jar, session) = require_staff(jar, &state).await?;
    if !can_manage_products(&session.profile) {
        return Err(ApiError::forbidden("บัญชีนี้ไม่มีสิทธิ์อัปโหลดรูปสินค้า"));
    }
    let product_id =
        Uuid::parse_str(&product_id).map_err(|_| ApiError::validation("รหัสสินค้าไม่ถูกต้อง"))?;
    let media_id =
        Uuid::parse_str(&media_id).map_err(|_| ApiError::validation("รหัสรูปสินค้าไม่ถูกต้อง"))?;
    if body.is_empty() {
        return Err(ApiError::bad_request("ไม่พบข้อมูลรูปภาพ"));
    }
    if body.len() > MAX_IMAGE_BYTES {
        return Err(ApiError::payload_too_large("รูปต้องมีขนาดไม่เกิน 8 MB"));
    }
    let content_type = headers
        .get(header::CONTENT_TYPE)
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.split(';').next())
        .ok_or_else(|| ApiError::validation("ไม่พบชนิดไฟล์รูป"))?;
    let extension = extension_for_mime(content_type)
        .ok_or_else(|| ApiError::validation("รองรับเฉพาะ JPG, PNG และ WebP"))?;
    let reader = ImageReader::new(Cursor::new(body.as_ref()))
        .with_guessed_format()
        .map_err(|_| ApiError::validation("ไม่สามารถอ่านไฟล์รูปได้"))?;
    let expected_format = match content_type {
        "image/jpeg" => ImageFormat::Jpeg,
        "image/png" => ImageFormat::Png,
        "image/webp" => ImageFormat::WebP,
        _ => unreachable!(),
    };
    if reader.format() != Some(expected_format) {
        return Err(ApiError::validation("ชนิดไฟล์ไม่ตรงกับข้อมูลรูป"));
    }
    let (width, height) = reader
        .into_dimensions()
        .map_err(|_| ApiError::validation("ไม่สามารถอ่านไฟล์รูปได้"))?;
    if width == 0 || height == 0 || width > 30_000 || height > 30_000 {
        return Err(ApiError::validation("ขนาดกว้างหรือสูงของรูปไม่ถูกต้อง"));
    }
    let storage_path = format!("products/{product_id}/{media_id}.{extension}");
    state
        .supabase
        .upload_product_media(
            &session.access_token,
            &storage_path,
            content_type,
            body.clone(),
        )
        .await
        .map_err(|error| {
            if error.status == StatusCode::CONFLICT {
                ApiError::conflict("มีรูปนี้อยู่แล้ว กรุณาเลือกรูปใหม่")
            } else {
                ApiError::internal()
            }
        })?;
    let uploaded = UploadedMedia {
        id: media_id.to_string(),
        storage_path,
        mime_type: content_type.to_owned(),
        file_size: body.len(),
        width,
        height,
    };

    Ok((
        jar,
        (StatusCode::CREATED, Json(json!({ "data": uploaded }))),
    ))
}

pub async fn remove_media(
    State(state): State<AppState>,
    jar: CookieJar,
    headers: HeaderMap,
    Json(input): Json<RemoveMediaInput>,
) -> Result<impl IntoResponse, ApiError> {
    require_origin(&headers, &state)?;
    let (jar, session) = require_staff(jar, &state).await?;
    if !can_manage_products(&session.profile) {
        return Err(ApiError::forbidden("บัญชีนี้ไม่มีสิทธิ์ลบรูปสินค้า"));
    }
    if input.storage_paths.len() > 10
        || input
            .storage_paths
            .iter()
            .any(|path| !valid_storage_path(path))
    {
        return Err(ApiError::validation("ตำแหน่งไฟล์รูปไม่ถูกต้อง"));
    }
    if !input.storage_paths.is_empty() {
        state
            .supabase
            .remove_product_media(&session.access_token, &input.storage_paths)
            .await
            .map_err(|_| ApiError::internal())?;
    }
    Ok((jar, StatusCode::NO_CONTENT))
}

fn valid_storage_path(path: &str) -> bool {
    let mut parts = path.split('/');
    if parts.next() != Some("products") {
        return false;
    }
    let Some(product_id) = parts.next() else {
        return false;
    };
    let Some(file_name) = parts.next() else {
        return false;
    };
    if parts.next().is_some() || Uuid::parse_str(product_id).is_err() {
        return false;
    }
    let Some((media_id, extension)) = file_name.rsplit_once('.') else {
        return false;
    };
    Uuid::parse_str(media_id).is_ok() && matches!(extension, "jpg" | "png" | "webp")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn storage_cleanup_is_restricted_to_product_images() {
        assert!(valid_storage_path(
            "products/550e8400-e29b-41d4-a716-446655440000/550e8400-e29b-41d4-a716-446655440001.webp"
        ));
        assert!(!valid_storage_path("avatars/user.webp"));
        assert!(!valid_storage_path("products/../private.txt"));
    }
}
