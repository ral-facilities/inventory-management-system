import { capitalize } from '@mui/material';
import { AllowedValues, CatalogueCategoryPropertyType } from '../api/api.types';
import { formatDateTimeStrings } from '../utils';
import { formatUpdatedValue } from './historyTable.component';

// Interface used to display history fields with appropriate formatting and user-friendly labels
export interface HistoryFieldConfig {
  label?: string;
  hidden?: boolean;
  formatValue?: (value: unknown) => string;
  // Config for the fields of a nested object, each shown as its own row
  fields?: Record<string, HistoryFieldConfig>;
  // Config for each element of an array field, elements are labelled by their
  // current name e.g. `Property (Resolution)`, or by their position e.g.
  // `Property 1` if the name is unknown
  items?: HistoryFieldConfig;
}

// Fields not listed for a collection are not displayed
const COMMON_HIDDEN_FIELDS: Record<string, HistoryFieldConfig> = {
  id: { hidden: true },
  code: { hidden: true },
  created_time: { hidden: true },
  modified_time: { hidden: true },
};

// Properties of catalogue items and items are the same
const ITEM_PROPERTIES_CONFIG: HistoryFieldConfig = {
  label: 'Properties',
  items: {
    label: 'Property',
    fields: {
      name: { label: 'Name' },
      value: {
        label: 'Value',
        formatValue: (value) =>
          typeof value === 'boolean'
            ? value
              ? 'Yes'
              : 'No'
            : formatUpdatedValue(value),
      },
      unit: { label: 'Unit' },
    },
  },
};

export const HISTORY_FIELDS_CONFIG: Record<
  string,
  Record<string, HistoryFieldConfig>
> = {
  manufacturers: {
    ...COMMON_HIDDEN_FIELDS,
    name: { label: 'Name' },
    url: { label: 'URL' },
    telephone: { label: 'Telephone' },
    address: {
      label: 'Address',
      fields: {
        address_line: { label: 'Address Line' },
        town: { label: 'Town' },
        county: { label: 'County' },
        postcode: { label: 'Post/Zip code' },
        country: { label: 'Country' },
      },
    },
  },
  systems: {
    ...COMMON_HIDDEN_FIELDS,
    name: { label: 'Name' },
    description: { label: 'Description' },
    location: { label: 'Location' },
    owner: { label: 'Owner' },
    importance: {
      label: 'Importance',
      formatValue: (value) => capitalize(String(value)),
    },
    is_flagged: {
      label: 'Flagged',
      formatValue: (value) => (value ? 'Yes' : 'No'),
    },
  },
  catalogue_categories: {
    ...COMMON_HIDDEN_FIELDS,
    name: { label: 'Name' },
    is_leaf: { hidden: true },
    is_flagged: {
      label: 'Flagged',
      formatValue: (value) => (value ? 'Yes' : 'No'),
    },
    properties: {
      label: 'Properties',
      items: {
        label: 'Property',
        fields: {
          name: { label: 'Name' },
          type: {
            label: 'Type',
            formatValue: (value) =>
              (
                Object.keys(CatalogueCategoryPropertyType) as Array<
                  keyof typeof CatalogueCategoryPropertyType
                >
              ).find((key) => CatalogueCategoryPropertyType[key] === value) ??
              String(value),
          },
          unit: { label: 'Unit' },
          mandatory: {
            label: 'Mandatory',
            formatValue: (value) => (value ? 'Yes' : 'No'),
          },
          allowed_values: {
            label: 'Allowed Values',
            formatValue: (value) =>
              formatUpdatedValue((value as AllowedValues | null)?.values),
          },
        },
      },
    },
  },
  catalogue_items: {
    ...COMMON_HIDDEN_FIELDS,
    name: { label: 'Name' },
    description: { label: 'Description' },
    cost_gbp: { label: 'Cost (£)' },
    cost_to_rework_gbp: { label: 'Cost to Rework (£)' },
    days_to_replace: { label: 'Time to replace (days)' },
    days_to_rework: { label: 'Days to Rework' },
    expected_lifetime_days: { label: 'Expected Lifetime (Days)' },
    item_model_number: { label: 'Item Model Number' },
    is_obsolete: {
      label: 'Is Obsolete',
      formatValue: (value) => (value ? 'Yes' : 'No'),
    },
    obsolete_reason: { label: 'Obsolete Reason' },
    notes: { label: 'Notes' },
    is_flagged: {
      label: 'Flagged',
      formatValue: (value) => (value ? 'Yes' : 'No'),
    },
    properties: ITEM_PROPERTIES_CONFIG,
  },
  items: {
    ...COMMON_HIDDEN_FIELDS,
    serial_number: { label: 'Serial Number' },
    asset_number: { label: 'Asset Number' },
    purchase_order_number: { label: 'Purchase Order Number' },
    warranty_end_date: {
      label: 'Warranty End Date',
      formatValue: (value) =>
        value ? formatDateTimeStrings(String(value), false) : '',
    },
    delivered_date: {
      label: 'Delivered Date',
      formatValue: (value) =>
        value ? formatDateTimeStrings(String(value), false) : '',
    },
    is_defective: {
      label: 'Is Defective',
      formatValue: (value) => (value ? 'Yes' : 'No'),
    },
    usage_status: { label: 'Usage Status' },
    notes: { label: 'Notes' },
    properties: ITEM_PROPERTIES_CONFIG,
  },
};
