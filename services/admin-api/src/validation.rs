use std::sync::OnceLock;

use regex::Regex;
use uuid::Uuid;

use crate::{error::ApiError, models::CreateProductInput};

pub const MAX_IMAGE_BYTES: usize = 8 * 1024 * 1024;
pub const MAX_IMAGE_FILES: usize = 10;

pub fn validate_product(input: &CreateProductInput) -> Result<i64, ApiError> {
    Uuid::parse_str(&input.product_id).map_err(|_| ApiError::validation("รหัสสินค้าไม่ถูกต้อง"))?;
    validate_code(&input.product_code)?;
    validate_code(&input.sku)?;
    validate_text(&input.internal_name, 1, 200)?;
    validate_text(&input.product_type, 0, 80)?;
    if !matches!(input.status.as_str(), "draft" | "active") {
        return Err(ApiError::validation("สถานะสินค้าไม่ถูกต้อง"));
    }
    validate_localized(&input.thai)?;
    validate_localized(&input.english)?;
    if input.media.len() > MAX_IMAGE_FILES {
        return Err(ApiError::validation("สินค้าใส่รูปได้ไม่เกิน 10 รูป"));
    }
    for media in &input.media {
        let id =
            Uuid::parse_str(&media.id).map_err(|_| ApiError::validation("รหัสรูปสินค้าไม่ถูกต้อง"))?;
        let extension = extension_for_mime(&media.mime_type)
            .ok_or_else(|| ApiError::validation("รองรับเฉพาะ JPG, PNG และ WebP"))?;
        let expected = format!("products/{}/{id}.{extension}", input.product_id);
        if media.storage_path != expected
            || media.file_size == 0
            || media.file_size > MAX_IMAGE_BYTES as u64
            || media.width == 0
            || media.height == 0
            || media.width > 30_000
            || media.height > 30_000
            || media.thai_alt_text.chars().count() > 500
            || media.english_alt_text.chars().count() > 500
        {
            return Err(ApiError::validation("ข้อมูลรูปสินค้าไม่ถูกต้อง"));
        }
    }
    parse_baht(&input.price_baht)
}

pub fn extension_for_mime(mime: &str) -> Option<&'static str> {
    match mime {
        "image/jpeg" => Some("jpg"),
        "image/png" => Some("png"),
        "image/webp" => Some("webp"),
        _ => None,
    }
}

fn validate_code(value: &str) -> Result<(), ApiError> {
    static CODE: OnceLock<Regex> = OnceLock::new();
    let regex = CODE.get_or_init(|| Regex::new(r"^[A-Z0-9][A-Z0-9_-]{1,63}$").expect("regex"));
    if regex.is_match(value) {
        Ok(())
    } else {
        Err(ApiError::validation("รหัสสินค้าหรือ SKU ไม่ถูกต้อง"))
    }
}

fn validate_localized(value: &crate::models::LocalizedProductInput) -> Result<(), ApiError> {
    validate_text(&value.name, 1, 200)?;
    validate_text(&value.short_description, 0, 500)?;
    validate_text(&value.description, 0, 10_000)?;
    static SLUG: OnceLock<Regex> = OnceLock::new();
    let regex =
        SLUG.get_or_init(|| Regex::new(r"^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$").expect("regex"));
    if value.slug.chars().count() < 2
        || value.slug.chars().count() > 160
        || !regex.is_match(&value.slug)
    {
        return Err(ApiError::validation("Slug ไม่ถูกต้อง"));
    }
    Ok(())
}

fn validate_text(value: &str, min: usize, max: usize) -> Result<(), ApiError> {
    let length = value.trim().chars().count();
    if length < min || length > max {
        Err(ApiError::validation("ข้อมูลสินค้าไม่ถูกต้อง"))
    } else {
        Ok(())
    }
}

fn parse_baht(value: &str) -> Result<i64, ApiError> {
    static PRICE: OnceLock<Regex> = OnceLock::new();
    let regex =
        PRICE.get_or_init(|| Regex::new(r"^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$").expect("regex"));
    if !regex.is_match(value) {
        return Err(ApiError::validation("ราคาสินค้าไม่ถูกต้อง"));
    }
    let (baht, satang) = value.split_once('.').unwrap_or((value, ""));
    let baht = baht
        .parse::<i64>()
        .map_err(|_| ApiError::validation("ราคาสินค้าไม่ถูกต้อง"))?;
    let satang = match satang.len() {
        0 => 0,
        1 => satang.parse::<i64>().unwrap_or(0) * 10,
        _ => satang.parse::<i64>().unwrap_or(0),
    };
    let amount = baht * 100 + satang;
    if amount > 0 {
        Ok(amount)
    } else {
        Err(ApiError::validation("ราคาต้องมากกว่า 0"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn converts_baht_to_satang_without_float_rounding() {
        assert_eq!(parse_baht("1290.50").expect("price"), 129_050);
        assert_eq!(parse_baht("99.9").expect("price"), 9_990);
    }

    #[test]
    fn accepts_only_the_supported_image_types() {
        assert_eq!(extension_for_mime("image/jpeg"), Some("jpg"));
        assert_eq!(extension_for_mime("image/gif"), None);
    }
}
