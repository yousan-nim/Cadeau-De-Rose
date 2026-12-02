use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Deserialize)]
pub struct AuthUser {
    pub id: String,
}

#[derive(Clone, Debug, Deserialize)]
pub struct AuthTokens {
    pub access_token: String,
    pub refresh_token: String,
    pub expires_in: i64,
    pub user: AuthUser,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct StaffProfile {
    #[serde(rename = "user_id")]
    pub user_id: String,
    #[serde(rename = "display_name")]
    pub display_name: String,
    pub role: String,
    pub status: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StaffProfileResponse {
    pub user_id: String,
    pub display_name: String,
    pub role: String,
    pub status: String,
}

impl From<StaffProfile> for StaffProfileResponse {
    fn from(profile: StaffProfile) -> Self {
        Self {
            user_id: profile.user_id,
            display_name: profile.display_name,
            role: profile.role,
            status: profile.status,
        }
    }
}

#[derive(Debug, Deserialize)]
pub struct ProductRow {
    pub id: String,
    pub product_code: String,
    pub internal_name: String,
    pub status: String,
    pub updated_at: String,
}

#[derive(Debug, Deserialize)]
pub struct VariantRow {
    pub product_id: String,
    pub sku: String,
    pub price_amount: i64,
    pub currency: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AdminProductListItem {
    pub id: String,
    pub product_code: String,
    pub internal_name: String,
    pub status: String,
    pub sku: String,
    pub price_amount: i64,
    pub currency: String,
    pub updated_at: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ProductMediaInput {
    pub id: String,
    pub storage_path: String,
    pub mime_type: String,
    pub file_size: u64,
    pub width: u32,
    pub height: u32,
    pub thai_alt_text: String,
    pub english_alt_text: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct LocalizedProductInput {
    pub name: String,
    pub slug: String,
    pub short_description: String,
    pub description: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CreateProductInput {
    pub product_id: String,
    pub product_code: String,
    pub internal_name: String,
    pub product_type: String,
    pub status: String,
    pub sku: String,
    pub price_baht: String,
    pub thai: LocalizedProductInput,
    pub english: LocalizedProductInput,
    pub media: Vec<ProductMediaInput>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct RemoveMediaInput {
    pub storage_paths: Vec<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UploadedMedia {
    pub id: String,
    pub storage_path: String,
    pub mime_type: String,
    pub file_size: usize,
    pub width: u32,
    pub height: u32,
}
