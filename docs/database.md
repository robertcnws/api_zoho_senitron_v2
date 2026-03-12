# Database Reference

Source of truth for the Supabase PostgreSQL schema.
All tables were restored from the legacy Django/PostgreSQL system.
Do not rename or drop tables without updating this document and all affected type/data files.

Last inspected: 2026-03-11

---

## Naming convention

All tables use Django's default naming: `{app_label}_{modelname}` in snake_case.

| Prefix | Module |
|---|---|
| `api_zoho_` | Zoho Inventory integration |
| `api_senitron_` | Senitron RFID integration |
| `django_*` / `auth_*` | Legacy Django infrastructure — do not use |

---

## Row counts (2026-03-11)

| Table | Rows |
|---|---|
| api_senitron_senitronitemassetlogs | 72,481 |
| api_senitron_notificationuser | 17,832 |
| api_senitron_timelineitem | 20,286 |
| api_zoho_zohoitemassetstrack | 4,063 |
| api_senitron_notification | 2,972 |
| api_senitron_senitronitemasset | 2,640 |
| api_zoho_zohoinventoryshipmentsalesorder | 1,434 |
| api_zoho_zohoskutrackinfo | 396 |
| api_zoho_zohoinventoryitem | 491 |
| api_senitron_senitronitem | 258 |
| api_zoho_loginuser | 6 |
| api_zoho_zohoshipmentorder | 0 |
| api_zoho_zohopackage | 0 |
| api_senitron_senitronstatus | 1 |

---

## Business tables

### api_zoho_zohoinventoryitem

Product catalog synced from Zoho Inventory. Core table for inventory views.

| Column | Type | Nullable | Notes |
|---|---|---|---|
| id | bigint | NO | PK |
| group_id | bigint | NO | |
| group_name | varchar | NO | |
| item_id | varchar | NO | Zoho item ID (unique) |
| item_id_int | bigint | YES | Integer form of item_id |
| name | varchar | NO | |
| status | varchar | NO | 'active' / 'inactive' |
| source | varchar | NO | |
| is_linked_with_zohocrm | boolean | NO | |
| item_type | varchar | NO | |
| description | text | YES | |
| rate | numeric | NO | |
| is_taxable | boolean | NO | |
| tax_id | bigint | YES | |
| tax_name | varchar | YES | |
| tax_percentage | numeric | YES | |
| purchase_description | text | YES | |
| purchase_rate | numeric | YES | |
| is_combo_product | boolean | NO | |
| product_type | varchar | NO | |
| attribute_id1 | bigint | YES | |
| attribute_name1 | varchar | YES | |
| reorder_level | integer | YES | |
| stock_on_hand | integer | NO | Current stock per Zoho |
| available_stock | integer | NO | |
| actual_available_stock | integer | NO | |
| sku | varchar | YES | SKU — key join field with Senitron |
| upc | bigint | YES | |
| ean | bigint | YES | |
| isbn | bigint | YES | |
| part_number | bigint | YES | |
| attribute_option_id1 | bigint | YES | |
| attribute_option_name1 | varchar | YES | |
| image_name | varchar | YES | |
| image_type | varchar | YES | |
| created_time | timestamptz | NO | |
| last_modified_time | timestamptz | NO | |
| hsn_or_sac | bigint | YES | |
| sat_item_key_code | varchar | YES | |
| unitkey_code | varchar | YES | |
| synced_with_senitron | boolean | NO | Whether this item is tracked in Senitron |
| ignore_errors | boolean | NO | Admin-flagged to suppress sync error notifications |

---

### api_zoho_zohoinventoryshipmentsalesorder

Sales orders from Zoho Inventory.

| Column | Type | Nullable | Notes |
|---|---|---|---|
| id | bigint | NO | PK |
| salesorder_id | varchar | NO | Zoho SO ID (unique) |
| salesorder_id_int | bigint | YES | |
| salesorder_number | varchar | YES | Human-readable SO number |
| date | date | YES | |
| status | varchar | YES | e.g. 'confirmed', 'shipped' |
| customer_id | varchar | YES | |
| customer_name | varchar | YES | |
| is_taxable | boolean | NO | |
| tax_id | varchar | YES | |
| tax_name | varchar | YES | |
| tax_percentage | double | YES | |
| currency_id | varchar | YES | |
| currency_code | varchar | YES | |
| currency_symbol | varchar | YES | |
| exchange_rate | double | YES | |
| delivery_method | varchar | YES | |
| total_quantity | double | YES | |
| sub_total | double | YES | |
| tax_total | double | YES | |
| total | double | YES | |
| created_by_email | varchar | YES | |
| created_by_name | varchar | YES | |
| salesperson_id | varchar | YES | |
| salesperson_name | varchar | YES | |
| is_test_order | boolean | NO | |
| notes | text | YES | |
| payment_terms | integer | NO | |
| payment_terms_label | varchar | YES | |
| line_items | jsonb | YES | Array of line items |
| shipping_address | jsonb | YES | |
| billing_address | jsonb | YES | |
| warehouses | jsonb | YES | |
| custom_fields | jsonb | YES | |
| order_sub_statuses | jsonb | YES | |
| shipment_sub_statuses | jsonb | YES | |
| created_time | timestamptz | YES | |
| last_modified_time | timestamptz | YES | |

---

### api_zoho_zohoshipmentorder

Shipment orders from Zoho. Currently empty — will populate as syncs run.

| Column | Type | Nullable | Notes |
|---|---|---|---|
| shipment_id | varchar | NO | PK |
| shipment_id_int | bigint | YES | |
| salesorder_id | varchar | YES | |
| salesorder_number | varchar | YES | |
| salesorder_date | date | NO | |
| date | date | NO | |
| status | varchar | YES | |
| detailed_status | varchar | YES | |
| carrier | varchar | YES | |
| tracking_number | varchar | YES | |
| tracking_link | varchar | YES | |
| customer_id | varchar | YES | |
| customer_name | varchar | YES | |
| total | numeric | NO | |
| created_time | timestamptz | NO | |
| last_modified_time | timestamptz | NO | |
| line_items | jsonb | YES | |
| packages | jsonb | YES | |
| *(+ ~40 additional fields)* | | | See types/database.ts |

---

### api_zoho_zohopackage

Packages within shipment orders. Currently empty.

| Column | Type | Nullable | Notes |
|---|---|---|---|
| package_id | varchar | NO | PK |
| salesorder_id | varchar | YES | |
| shipment_id | varchar | YES | FK → api_zoho_zohoshipmentorder.shipment_id |
| package_number | varchar | YES | |
| date | date | YES | |
| tracking_number | varchar | YES | |
| status | varchar | YES | |
| total_quantity | numeric | NO | |
| customer_name | varchar | YES | |
| zoho_shipment_id | varchar | YES | FK → api_zoho_zohoshipmentorder.shipment_id |
| line_items | jsonb | YES | |
| *(+ ~30 additional fields)* | | | See types/database.ts |

---

### api_zoho_zohoitemassetstrack

Snapshot of asset data per Zoho item at a point in time.

| Column | Type | Nullable | Notes |
|---|---|---|---|
| id | integer | NO | PK |
| item_id | varchar | YES | Zoho item ID |
| sku | varchar | YES | |
| assets | jsonb | YES | Raw asset snapshot blob |
| created_time | timestamptz | NO | When snapshot was taken |

---

### api_zoho_zohoskutrackinfo

SKU reconciliation snapshots — how many SKUs were matched/missing/excess vs Senitron.

| Column | Type | Nullable | Notes |
|---|---|---|---|
| id | integer | NO | PK |
| sku_tracked | integer | NO | Total SKUs tracked in Zoho |
| sku_matched | integer | NO | SKUs found in both systems |
| sku_missing | integer | NO | In Zoho but not Senitron |
| sku_excess | integer | NO | In Senitron but not Zoho |
| date | timestamptz | NO | Snapshot timestamp |

---

### api_senitron_senitronitem

Summary-level RFID inventory items from Senitron.

| Column | Type | Nullable | Notes |
|---|---|---|---|
| id | bigint | NO | PK |
| item_number | varchar | NO | Unique; matches Zoho item_id |
| item_number_int | bigint | YES | Integer form |
| tags_count | integer | NO | Number of RFID tags |
| qty | integer | NO | Current quantity |

---

### api_senitron_senitronitemasset

Individual RFID-tagged assets. One row per physical tag.

| Column | Type | Nullable | Notes |
|---|---|---|---|
| id | bigint | NO | PK |
| serial_number | varchar | YES | |
| item_number | varchar | YES | FK → api_senitron_senitronitem.item_number |
| alt_serial | varchar | YES | |
| first_seen | timestamptz | YES | |
| last_seen | timestamptz | YES | |
| last_zone | varchar | YES | |
| handheld_reader | varchar | YES | |
| static_zone | varchar | YES | |
| epc | varchar | YES | RFID EPC code |
| status_id | bigint | YES | FK → api_senitron_senitronstatus.id |
| senitron_item_id | bigint | YES | FK → api_senitron_senitronitem.id |
| read | boolean | NO | |
| date_read | timestamptz | YES | |
| current_units | double | NO | |
| storage_unit | double | NO | |
| adjust_qty | integer | NO | |
| created_at | timestamptz | YES | |
| updated_at | timestamptz | YES | |
| attr1–attr10 | varchar | YES | Flexible attribute fields |

---

### api_senitron_senitronitemassetlogs

Audit trail of RFID asset status transitions. Largest table (72k rows).

| Column | Type | Nullable | Notes |
|---|---|---|---|
| id | bigint | NO | PK |
| senitron_id | integer | YES | Senitron's own log ID |
| serial_number | varchar | YES | |
| item_number | varchar | YES | |
| alt_serial | varchar | YES | |
| last_seen | timestamptz | YES | |
| last_zone | varchar | YES | |
| epc | varchar | YES | |
| last_status_id | integer | YES | Status before transition |
| last_status_name | varchar | YES | |
| current_status_id | integer | YES | Status after transition |
| current_status_name | varchar | YES | |
| user | varchar | YES | Who made the change |
| reason | text | YES | |
| created_at | timestamptz | YES | |
| updated_at | timestamptz | YES | |
| created_time | timestamptz | NO | Indexed — use for date filtering |

---

### api_senitron_senitronstatus

RFID asset status codes. Currently only one status exists: "Live".

| Column | Type | Nullable | Notes |
|---|---|---|---|
| id | bigint | NO | PK |
| name | varchar | NO | e.g. "Live" |
| senitron_id | integer | YES | Senitron's internal ID |

---

### api_senitron_timelineitem

Cross-system change log. Records every time a Zoho or Senitron quantity/status changes.
Key table for the reconciliation dashboard.

| Column | Type | Nullable | Notes |
|---|---|---|---|
| id | bigint | NO | PK |
| item_number | varchar | NO | Zoho item ID (indexed) |
| previous_stock_on_hand | integer | YES | Zoho stock before change |
| actual_stock_on_hand | integer | YES | Zoho stock after change |
| date_actual_stock_on_hand | timestamptz | YES | When Zoho stock changed |
| previous_status_zoho | varchar | YES | |
| actual_status_zoho | varchar | YES | |
| date_actual_status_zoho | timestamptz | YES | |
| previous_quantity | integer | YES | Senitron qty before |
| actual_quantity | integer | YES | Senitron qty after |
| date_actual_quantity | timestamptz | YES | When Senitron qty changed |
| previous_status_senitron_id | bigint | YES | FK → api_senitron_senitronstatus.id |
| actual_status_senitron_id | bigint | YES | FK → api_senitron_senitronstatus.id |
| date_previous_status_senitron | timestamptz | YES | |
| date_actual_status_senitron | timestamptz | YES | |
| senitron_item_id | bigint | YES | FK → api_senitron_senitronitem.id |
| zoho_item_id | bigint | YES | FK → api_zoho_zohoinventoryitem.id |
| text | text | YES | Human-readable description of the change |

---

## Operational state tables

### api_zoho_appconfig

Singleton (1 row). Zoho OAuth connection state.
⚠️ Contains sensitive fields. Secrets should be migrated to environment variables.

| Column | Type | Notes |
|---|---|---|
| id | integer | PK |
| zoho_client_id | varchar | Move to env |
| zoho_client_secret | varchar | Move to env |
| zoho_org_id | varchar | Keep — used in API calls |
| zoho_redirect_uri | varchar | |
| zoho_refresh_token | varchar | Move to env |
| zoho_refresh_time | interval | |
| zoho_connection_configured | boolean | |
| zoho_last_sync_time | timestamptz | |

---

### api_zoho_jobsupdatingtimes

Single row. Tracks timestamp of last successful sync across all jobs.

| Column | Type | Notes |
|---|---|---|
| id | integer | PK |
| last_updated | timestamptz | Updated at end of each successful sync |

---

### api_zoho_manualupdatingjobs

Single row. Sync lock state — prevents concurrent sync runs.

| Column | Type | Notes |
|---|---|---|
| id | integer | PK |
| is_running | boolean | True while a sync is in progress |
| last_updated | timestamptz | |

---

## Notification tables

### api_senitron_notification

System notifications generated by sync jobs.

| Column | Type | Notes |
|---|---|---|
| id | bigint | PK |
| module | varchar | Source module (indexed) |
| info | text | Notification message |
| type | varchar | Default: 'load' |
| created_at | timestamptz | |
| updated_at | timestamptz | |

---

### api_senitron_notificationuser

Per-user read/unread state for notifications.

| Column | Type | Notes |
|---|---|---|
| id | integer | PK |
| notification_id | bigint | FK → api_senitron_notification.id |
| user_id | bigint | FK → api_zoho_loginuser.id ⚠️ Needs remapping to Supabase Auth UUID |
| username | varchar | Denormalized username |
| read | boolean | |
| created_at | timestamptz | |
| updated_at | timestamptz | |

---

## Legacy auth tables (do not use in new code)

| Table | Status |
|---|---|
| api_zoho_loginuser | Read-only during migration. 6 users. Replace with Supabase Auth. |
| api_zoho_loginuser_groups | Unused after migration |
| api_zoho_loginuser_user_permissions | Unused after migration |
| auth_group | Django auth — ignore |
| auth_group_permissions | Django auth — ignore |
| auth_permission | Django auth — ignore |
| django_admin_log | Django admin — ignore |
| django_content_type | Django internals — ignore |
| django_migrations | Django internals — ignore |
| django_session | Django sessions — ignore |
| django_celery_beat_* | Celery schedule — all empty, ignore |

---

## Key relationships

```
api_zoho_zohoinventoryitem.item_id
  ↕ (item_number = item_id)
api_senitron_senitronitem.item_number

api_senitron_senitronitemasset.item_number → api_senitron_senitronitem.item_number
api_senitron_senitronitemasset.senitron_item_id → api_senitron_senitronitem.id
api_senitron_senitronitemasset.status_id → api_senitron_senitronstatus.id

api_senitron_senitronitemassetlogs.item_number → api_senitron_senitronitem.item_number

api_senitron_timelineitem.item_number → api_zoho_zohoinventoryitem.item_id
api_senitron_timelineitem.zoho_item_id → api_zoho_zohoinventoryitem.id
api_senitron_timelineitem.senitron_item_id → api_senitron_senitronitem.id

api_zoho_zohopackage.zoho_shipment_id → api_zoho_zohoshipmentorder.shipment_id

api_senitron_notificationuser.notification_id → api_senitron_notification.id
api_senitron_notificationuser.user_id → api_zoho_loginuser.id  ← pending migration
```
