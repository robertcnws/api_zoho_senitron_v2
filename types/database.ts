/**
 * Database types for all Supabase tables.
 * Derived from the live schema (inspected 2026-03-11).
 * Column names are snake_case matching Supabase/PostgreSQL exactly.
 *
 * Do not invent fields. Update this file when the schema changes.
 * Reference: docs/database.md
 */

// ---------------------------------------------------------------------------
// Zoho tables
// ---------------------------------------------------------------------------

export type ZohoInventoryItem = {
  id: number
  group_id: number
  group_name: string
  item_id: string
  item_id_int: number | null
  name: string
  status: string
  source: string
  is_linked_with_zohocrm: boolean
  item_type: string
  description: string | null
  rate: number
  is_taxable: boolean
  tax_id: number | null
  tax_name: string | null
  tax_percentage: number | null
  purchase_description: string | null
  purchase_rate: number | null
  is_combo_product: boolean
  product_type: string
  attribute_id1: number | null
  attribute_name1: string | null
  reorder_level: number | null
  stock_on_hand: number
  available_stock: number
  actual_available_stock: number
  sku: string | null
  upc: number | null
  ean: number | null
  isbn: number | null
  part_number: number | null
  attribute_option_id1: number | null
  attribute_option_name1: string | null
  image_name: string | null
  image_type: string | null
  created_time: string
  last_modified_time: string
  hsn_or_sac: number | null
  sat_item_key_code: string | null
  unitkey_code: string | null
  synced_with_senitron: boolean
  ignore_errors: boolean
}

export type ZohoSalesOrder = {
  id: number
  salesorder_id: string
  salesorder_id_int: number | null
  salesorder_number: string | null
  date: string | null
  status: string | null
  customer_id: string | null
  customer_name: string | null
  is_taxable: boolean
  tax_id: string | null
  tax_name: string | null
  tax_percentage: number | null
  currency_id: string | null
  currency_code: string | null
  currency_symbol: string | null
  exchange_rate: number | null
  delivery_method: string | null
  total_quantity: number | null
  sub_total: number | null
  tax_total: number | null
  total: number | null
  created_by_email: string | null
  created_by_name: string | null
  salesperson_id: string | null
  salesperson_name: string | null
  is_test_order: boolean
  notes: string | null
  payment_terms: number
  payment_terms_label: string | null
  line_items: unknown | null
  shipping_address: unknown | null
  billing_address: unknown | null
  warehouses: unknown | null
  custom_fields: unknown | null
  order_sub_statuses: unknown | null
  shipment_sub_statuses: unknown | null
  created_time: string | null
  last_modified_time: string | null
}

export type ZohoShipmentOrder = {
  shipment_id: string
  shipment_id_int: number | null
  salesorder_id: string | null
  salesorder_number: string | null
  salesorder_date: string
  salesorder_fulfilment_status: string | null
  sales_channel: string | null
  sales_channel_formatted: string | null
  shipment_number: string | null
  date: string
  shipment_status: string | null
  shipment_sub_status: string | null
  status: string | null
  detailed_status: string | null
  status_message: string | null
  carrier: string | null
  tracking_carrier_code: string | null
  service: string | null
  delivery_days: string | null
  source_id: string | null
  label_format: string | null
  source_name: string | null
  delivery_guarantee: boolean
  reference_number: string | null
  customer_id: string | null
  customer_name: string | null
  is_taxable: boolean
  tax_id: string | null
  tax_name: string | null
  tax_percentage: number
  currency_id: string | null
  currency_code: string | null
  currency_symbol: string | null
  exchange_rate: number
  discount: number
  is_discount_before_tax: boolean
  discount_type: string | null
  estimate_id: string | null
  delivery_method: string | null
  delivery_method_id: string | null
  tracking_number: string | null
  tracking_link: string | null
  last_tracking_update_date: string | null
  expected_delivery_date: string | null
  shipment_delivered_date: string | null
  shipment_type: string
  is_carrier_shipment: boolean
  is_tracking_enabled: boolean
  is_forms_available: boolean
  is_email_notification_enabled: boolean
  shipping_charge: number
  sub_total: number
  tax_total: number
  total: number
  price_precision: number
  is_emailed: boolean
  notes: string | null
  template_id: string | null
  template_name: string | null
  template_type: string | null
  created_time: string
  last_modified_time: string
  associated_packages_count: number
  created_by_id: string | null
  last_modified_by_id: string | null
  contact_persons: unknown | null
  invoices: unknown | null
  line_items: unknown | null
  packages: unknown | null
  billing_address: unknown | null
  shipping_address: unknown | null
  custom_fields: unknown | null
  custom_field_hash: unknown | null
  documents: unknown | null
  taxes: unknown | null
  tracking_statuses: unknown | null
  multipiece_shipments: unknown | null
}

export type ZohoPackage = {
  package_id: string
  salesorder_id: string | null
  salesorder_number: string | null
  salesorder_date: string | null
  sales_channel: string | null
  sales_channel_formatted: string | null
  salesorder_fulfilment_status: string | null
  shipment_id: string | null
  shipment_number: string | null
  shipment_order: unknown | null
  package_number: string | null
  date: string | null
  shipping_date: string | null
  delivery_method: string | null
  delivery_method_id: string | null
  tracking_number: string | null
  tracking_link: string | null
  expected_delivery_date: string | null
  shipment_delivered_date: string | null
  status: string | null
  detailed_status: string | null
  status_message: string | null
  carrier: string | null
  service: string | null
  delivery_days: string | null
  delivery_guarantee: boolean
  total_quantity: number
  customer_id: string | null
  customer_name: string | null
  email: string | null
  phone: string | null
  mobile: string | null
  created_by_id: string | null
  last_modified_by_id: string | null
  created_time: string | null
  last_modified_time: string | null
  notes: string | null
  terms: string | null
  is_emailed: boolean
  is_advanced_tracking_missing: boolean
  zoho_shipment_id: string | null
  contact_persons: unknown | null
  line_items: unknown | null
  custom_fields: unknown | null
  custom_field_hash: unknown | null
  shipmentorder_custom_fields: unknown | null
  billing_address: unknown | null
  shipping_address: unknown | null
  picklists: unknown | null
  template_id: string | null
  template_name: string | null
  template_type: string | null
}

export type ZohoItemAssetsTrack = {
  id: number
  item_id: string | null
  sku: string | null
  assets: unknown | null
  created_time: string
}

export type ZohoSkuTrackInfo = {
  id: number
  sku_tracked: number
  sku_matched: number
  sku_missing: number
  sku_excess: number
  date: string
}

// ---------------------------------------------------------------------------
// Senitron tables
// ---------------------------------------------------------------------------

export type SenitronItem = {
  id: number
  item_number: string
  item_number_int: number | null
  tags_count: number
  qty: number
}

export type SenitronStatus = {
  id: number
  name: string
  senitron_id: number | null
}

export type SenitronItemAsset = {
  id: number
  serial_number: string | null
  item_number: string | null
  alt_serial: string | null
  first_seen: string | null
  last_seen: string | null
  last_seen_antenna: string | null
  last_zone: string | null
  handheld_reader: string | null
  handheld_last_seen: string | null
  static_zone: string | null
  static_zone_last_update: string | null
  receiving_date: string | null
  current_units: number
  storage_unit: number
  adjust_qty: number
  attr1: string | null
  attr2: string | null
  attr3: string | null
  attr4: string | null
  attr5: string | null
  attr6: string | null
  attr7: string | null
  attr8: string | null
  attr9: string | null
  attr10: string | null
  created_at: string | null
  updated_at: string | null
  epc: string | null
  text3: string | null
  status_id: number | null
  date_read: string | null
  read: boolean
  senitron_item_id: number | null
}

export type SenitronItemAssetLog = {
  id: number
  senitron_id: number | null
  serial_number: string | null
  item_number: string | null
  alt_serial: string | null
  last_seen: string | null
  last_zone: string | null
  epc: string | null
  last_status_id: number | null
  last_status_name: string | null
  current_status_id: number | null
  current_status_name: string | null
  user: string | null
  reason: string | null
  created_at: string | null
  updated_at: string | null
  created_time: string
}

export type TimelineItem = {
  id: number
  item_number: string
  previous_stock_on_hand: number | null
  date_previous_stock_on_hand: string | null
  actual_stock_on_hand: number | null
  date_actual_stock_on_hand: string | null
  previous_status_zoho: string | null
  date_previous_status_zoho: string | null
  actual_status_zoho: string | null
  date_actual_status_zoho: string | null
  previous_quantity: number | null
  date_previous_quantity: string | null
  actual_quantity: number | null
  date_actual_quantity: string | null
  date_previous_status_senitron: string | null
  date_actual_status_senitron: string | null
  actual_status_senitron_id: number | null
  previous_status_senitron_id: number | null
  senitron_item_id: number | null
  zoho_item_id: number | null
  text: string | null
}

// ---------------------------------------------------------------------------
// Notification tables
// ---------------------------------------------------------------------------

export type Notification = {
  id: number
  module: string
  info: string
  type: string
  created_at: string
  updated_at: string
}

export type NotificationUser = {
  id: number
  notification_id: number
  user_id: number | null
  username: string
  read: boolean
  created_at: string
  updated_at: string
}

// ---------------------------------------------------------------------------
// Operational state tables
// ---------------------------------------------------------------------------

export type LoginUser = {
  id: number
  /** FK → auth.users(id). Null for legacy rows not yet linked. */
  auth_uuid: string | null
  username: string
  /** Always '!' — Supabase Auth handles authentication */
  password: string
  email: string
  first_name: string
  last_name: string
  is_staff: boolean
  is_active: boolean
  is_superuser: boolean
  last_login: string | null
  date_joined: string
  phone_number: string | null
  country: string | null
  state: string | null
  city: string | null
  address: string | null
  zip_code: string | null
  gender: string | null
}

export type AppConfig = {
  id: number
  zoho_client_id: string | null
  zoho_client_secret: string | null
  zoho_org_id: string | null
  zoho_redirect_uri: string | null
  zoho_refresh_time: string | null
  zoho_refresh_token: string | null
  zoho_connection_configured: boolean | null
  zoho_last_sync_time: string | null
}

export type JobsUpdatingTimes = {
  id: number
  last_updated: string
}

export type ManualUpdatingJobs = {
  id: number
  is_running: boolean
  last_updated: string
}

// ---------------------------------------------------------------------------
// Table name constants — use these instead of string literals
// ---------------------------------------------------------------------------

export const DB_TABLES = {
  loginUser: "api_zoho_loginuser",
  zohoInventoryItem: "api_zoho_zohoinventoryitem",
  zohoSalesOrder: "api_zoho_zohoinventoryshipmentsalesorder",
  zohoShipmentOrder: "api_zoho_zohoshipmentorder",
  zohoPackage: "api_zoho_zohopackage",
  zohoItemAssetsTrack: "api_zoho_zohoitemassetstrack",
  zohoSkuTrackInfo: "api_zoho_zohoskutrackinfo",
  zohoAppConfig: "api_zoho_appconfig",
  zohoJobsUpdatingTimes: "api_zoho_jobsupdatingtimes",
  zohoManualUpdatingJobs: "api_zoho_manualupdatingjobs",
  senitronItem: "api_senitron_senitronitem",
  senitronStatus: "api_senitron_senitronstatus",
  senitronItemAsset: "api_senitron_senitronitemasset",
  senitronItemAssetLog: "api_senitron_senitronitemassetlogs",
  timelineItem: "api_senitron_timelineitem",
  notification: "api_senitron_notification",
  notificationUser: "api_senitron_notificationuser",
} as const
