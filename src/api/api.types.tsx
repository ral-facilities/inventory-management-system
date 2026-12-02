interface BaseFieldsMixin {
  created_time: string;
  modified_time: string;
  modified_comment: string | null;
  modified_by: string;
}

export interface APIError {
  detail: string;
}

export interface BreadcrumbsInfo {
  trail: [id: string, name: string][];
  full_trail: boolean;
}

// ------------------------------------ RULE -------------------------------------------------------

export interface Rule {
  id: string;
  src_system_type: SystemType | null;
  dst_system_type: SystemType | null;
  dst_usage_status: UsageStatus | null;
}

// ------------------------------------- SPARES -----------------------------------------------------

export interface SparesDefinition {
  system_types: SystemType[];
}

// ------------------------------------- IN USE -----------------------------------------------------

export type InUseDefinition = SparesDefinition;
// ------------------------------------ MANUFACTURERS -----------------------------------------------

interface AddressPost {
  address_line: string;
  town?: string | null;
  county?: string | null;
  country: string;
  postcode: string;
}
type Address = Required<AddressPost>;

type AddressPatch = Partial<AddressPost>;

export interface ManufacturerPost {
  name: string;
  url?: string | null;
  address: AddressPost;
  telephone?: string | null;
}

export interface ManufacturerPatch extends Partial<
  Omit<ManufacturerPost, 'address'>
> {
  address?: AddressPatch;
}

export interface Manufacturer
  extends Required<Omit<ManufacturerPost, 'address'>>, BaseFieldsMixin {
  id: string;
  code: string;
  address: Address;
}

// ------------------------------------ UNITS -------------------------------------------------------

export interface UnitPost {
  value: string;
}

export interface Unit extends UnitPost, BaseFieldsMixin {
  id: string;
  code: string;
}

// ------------------------------------ USAGE STATUSES -----------------------------------------------

export interface UsageStatusPost {
  value: string;
}
export interface UsageStatus extends UsageStatusPost, BaseFieldsMixin {
  id: string;
  code: string;
}

// ------------------------------------ SYSTEMS ------------------------------------------------------

export enum SystemImportanceType {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

export interface SystemPost {
  name: string;
  description?: string | null;
  location?: string | null;
  owner?: string | null;
  type_id: string;
  importance: SystemImportanceType;
  parent_id?: string | null;
  modified_comment: string | null;
}

export type SystemPatch = Partial<SystemPost>;

export interface System extends BaseFieldsMixin, Required<SystemPost> {
  id: string;
  code: string;
  is_flagged: boolean | null;
}

export interface SystemType {
  id: string;
  value: string;
  description: string;
}

// ------------------------------------ CATALOGUE CATEGORIES ------------------------------------

export enum AllowedValuesListType {
  Any = 'any',
  List = 'list',
}
export interface AllowedValuesList {
  type: 'list';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  values: any[];
}
export type AllowedValues = AllowedValuesList;

export enum CatalogueCategoryPropertyType {
  Number = 'number',
  Text = 'string',
  Boolean = 'boolean',
}

export interface CatalogueCategoryPostProperty {
  name: string;
  type: CatalogueCategoryPropertyType;
  unit_id?: string | null;
  mandatory: boolean;
  allowed_values?: AllowedValues | null;
}

export interface CatalogueCategoryPropertyPost extends CatalogueCategoryPostProperty {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  default_value: any;
  modified_comment: string | null;
}

export interface CatalogueCategoryPropertyPatch {
  name?: string;
  allowed_values?: AllowedValues | null;
  unit_id?: string | null;
  modified_comment?: string | null;
}

export interface CatalogueCategoryProperty extends Required<CatalogueCategoryPostProperty> {
  id: string;
  unit: string | null;
}

export interface CatalogueCategoryPost {
  name: string;
  is_leaf: boolean;
  parent_id?: string | null;
  properties?: CatalogueCategoryPostProperty[] | null;
  modified_comment: string | null;
}

export type CatalogueCategoryPatch = Partial<CatalogueCategoryPost>;

export interface CatalogueCategory
  extends Required<Omit<CatalogueCategoryPost, 'properties'>>, BaseFieldsMixin {
  id: string;
  code: string;
  is_flagged: boolean | null;
  properties: CatalogueCategoryProperty[];
}

// ------------------------------------ CATALOGUE ITEMS ------------------------------------

export interface PropertyPost {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: any;
}

export interface Property extends PropertyPost {
  name: string;
  unit_id: string | null;
  unit: string | null;
}

export interface CatalogueItemPost {
  catalogue_category_id: string;
  manufacturer_id: string;
  name: string;
  description?: string | null;
  cost_gbp: number;
  cost_to_rework_gbp?: number | null;
  days_to_replace: number;
  days_to_rework?: number | null;
  expected_lifetime_days?: number | null;
  item_model_number?: string | null;
  is_obsolete: boolean;
  obsolete_reason?: string | null;
  obsolete_replacement_catalogue_item_id?: string | null;
  notes?: string | null;
  properties?: PropertyPost[] | null;
}

export type CatalogueItemPatch = Partial<CatalogueItemPost>;
export interface CatalogueItem
  extends BaseFieldsMixin, Required<Omit<CatalogueItemPost, 'properties'>> {
  id: string;
  properties: Property[];
  number_of_spares: number | null;
  number_of_spares_required: number | null;
  criticality: number | null;
  is_flagged: boolean | null;
}

// ------------------------------------ ITEMS ------------------------------------------------

export interface ItemPost {
  catalogue_item_id: string;
  system_id: string;
  purchase_order_number?: string | null;
  is_defective: boolean;
  usage_status_id: string;
  warranty_end_date?: string | null;
  asset_number?: string | null;
  serial_number?: string | null;
  delivered_date?: string | null;
  notes?: string | null;
  properties?: PropertyPost[] | null;
  modified_comment: string | null;
}

export type ItemPatch = Partial<ItemPost>;

export interface Item
  extends BaseFieldsMixin, Required<Omit<ItemPost, 'properties'>> {
  id: string;
  usage_status: string;
  properties: Property[];
}
// ------------------------------------ HISTORY API -----------------------------------------

export interface HistoryEntry {
  id: string;
  entity_id: string;
  operation_type: string;
  entity_modified_time: string;
  entity_modified_comment: string | null;
  entity_modified_by: string;
  updated_fields: Record<string, unknown>;
}

// ------------------------------------ OBJECT STORAGE API -----------------------------------------

export interface ObjectFilePostBase {
  file_name: string;
  title?: string | null;
  description?: string | null;
}

export type ObjectFilePatchBase = Partial<ObjectFilePostBase>;

export interface ObjectFileUploadMetadata extends ObjectFilePostBase {
  entity_id: string;
}

// ------------------------------------ ATTACHMENTS ------------------------------------------------

// This is AttachmentPost on the object-store-api
export type AttachmentPostMetadata = ObjectFileUploadMetadata;

export interface AttachmentUploadInfo {
  url: string;
  fields: Record<string, string>;
}

export interface AttachmentMetadata
  extends
    Required<AttachmentPostMetadata>,
    Omit<BaseFieldsMixin, 'modified_comment' | 'modified_by'> {
  id: string;
}

export interface AttachmentPostMetadataResponse extends AttachmentMetadata {
  upload_info: AttachmentUploadInfo;
}

export type AttachmentMetadataPatch = ObjectFilePatchBase;

export interface AttachmentMetadataWithURL extends AttachmentMetadata {
  /* The url has a `ResponseContentDisposition` set in the url, for downloading attachments.
  This allows links to be downloaded directly to the user's computer and not to their client first. */
  download_url: string;
}

// ------------------------------------ IMAGES ------------------------------------------------
export interface ImagePost extends ObjectFileUploadMetadata {
  upload_file: File;
}

export interface APIImage
  extends
    Required<Omit<ImagePost, 'upload_file'>>,
    Omit<BaseFieldsMixin, 'modified_comment' | 'modified_by'> {
  id: string;
  primary: boolean;
  thumbnail_base64: string;
}

export interface ImageMetadataPatch extends ObjectFilePatchBase {
  primary?: boolean | null;
}
export interface APIImageWithURL extends APIImage {
  /* Each url has a different `ResponseContentDisposition` set in the url, for viewing images inline and
  downloading respectively. This allows links to be downloaded directly to the user's computer and
  not to their client first. */
  view_url: string;
  download_url: string;
}

// ------------------------------------ JOB SCHEDULER ------------------------------------------------

export enum JobStatus {
  Running = 'running',
  Failed = 'failed',
  Finished = 'finished',
}

export interface Job {
  id: string;
  last_executed_start_time: string | null;
  last_executed_end_time: string | null;
  status: JobStatus | null;
  last_successful_executed_start_time: string | null;
  last_successful_executed_end_time: string | null;
  last_successful_duration_seconds: number | null;
  next_scheduled_execution_time: string;
}

// ------------------------------- INGEST -----------------------------------------------------

export interface CatalogueItemSpreadsheetMetadata {
  catalogue_category_id: string;
}

// ------------------------------------ HISTORY API -----------------------------------------

export interface ItemSystemsHistoryEntry {
  system_id: string;
  system_name: string;
  entered_at: string;
  entered_by: string;
  entered_comment: string | null;
  removed_at: string | null;
  removed_by: string | null;
  removed_comment: string | null;
}

export interface SystemItemsHistoryEntry {
  item_id: string;
  item_serial_number: string;
  entered_at: string;
  entered_by: string;
  entered_comment: string | null;
  removed_at: string | null;
  removed_by: string | null;
  removed_comment: string | null;
}
