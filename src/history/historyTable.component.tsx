import ClearIcon from '@mui/icons-material/Clear';
import {
  Box,
  Button,
  capitalize,
  Link,
  TableCellBaseProps,
  TableRow,
} from '@mui/material';
import {
  MRT_ColumnDef,
  MaterialReactTable,
  useMaterialReactTable,
} from 'material-react-table';
import { MRT_Localization_EN } from 'material-react-table/locales/en';
import React from 'react';
import {
  FLEX_CONTAINER_PROPS,
  FLEX_TABLE_CONTAINER_PROP,
  MINIMUM_TABLE_HEIGHT,
} from '../common/consts.tsx';
import { usePreservedTableState } from '../common/preservedTableState.component.tsx';
import {
  COLUMN_FILTER_FUNCTIONS,
  COLUMN_FILTER_MODE_OPTIONS,
  COLUMN_FILTER_VARIANTS,
  OverflowTip,
  TableBodyCellOverFlowTip,
  TableCellOverFlowTipProps,
  TableHeaderOverflowTip,
  customFilterFunctions,
  displayTableRowCountText,
  formatDateTimeStrings,
  getInitialColumnFilterFnState,
  mrtTheme,
} from '../utils.tsx';
import { useGetHistoryEntries } from '../api/history.tsx';
import {
  AllowedValues,
  CatalogueCategoryPropertyType,
  HistoryEntry,
} from '../api/api.types.tsx';
import { useLocation } from 'react-router';

const getCollectionName = (path: string[]): string => {
  if (path.includes('manufacturers')) return 'manufacturers';
  if (path.includes('systems')) return 'systems';
  if (path.includes('catalogue') && !path.includes('items')) {
    return 'catalogue_categories';
  }
  if (path.includes('catalogue') && path.includes('items')) {
    const itemCount = path.filter((segment) => segment === 'items').length;
    return itemCount > 1 ? 'items' : 'catalogue_items';
  }

  return ''; // Will just cause no data to be returned
};

const getOperationTypeName = (operation: string): string => {
  switch (operation) {
    case 'insert':
      return 'Create';
    case 'replace':
      return 'Update';
    default:
      return capitalize(operation);
  }
};

// Interface used to display history fields with appropriate formatting and user-friendly labels
interface HistoryFieldConfig {
  label?: string;
  hidden?: boolean;
  formatValue?: (value: unknown) => string;
  // Config for the fields of a nested object, each shown as its own row
  fields?: Record<string, HistoryFieldConfig>;
  // Config for each element of an array field, elements are labelled by their
  // position e.g. `Property 1`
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

const HISTORY_FIELDS_CONFIG: Record<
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

const formatUpdatedValue = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(formatUpdatedValue).join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

type HistoryFieldLeaf = { updated_field: string; updated_value: string };

type HistoryFieldRow = HistoryEntry & HistoryFieldLeaf;

// Recursively converts an updated field into the rows to display based on the
// config. Nested fields are labelled `Parent - Child` (e.g. `Address - Town`)
// and array elements by position (e.g. `Property 1 - Name`)
const flattenUpdatedField = (
  path: string[],
  value: unknown,
  config: HistoryFieldConfig | undefined,
  label?: string
): HistoryFieldLeaf[] => {
  if (!config || config.hidden) return [];

  const [segment, ...remainingPath] = path;

  // Array element e.g. `properties.0`
  if (config.items) {
    const toElementRows = (
      index: number,
      elementValue: unknown,
      rest: string[]
    ) =>
      flattenUpdatedField(
        rest,
        elementValue,
        config.items,
        `${config.items?.label ?? label} ${index + 1}`
      );

    if (segment !== undefined)
      return toElementRows(Number(segment), value, remainingPath);
    if (segment === undefined && Array.isArray(value))
      return value.flatMap((element, index) =>
        toElementRows(index, element, [])
      );
  }

  const childRows = (
    childField: string,
    rest: string[],
    childValue: unknown
  ) => {
    const childConfig = config.fields?.[childField];
    const childLabel = childConfig?.label ?? childField;
    return flattenUpdatedField(
      rest,
      childValue,
      childConfig,
      label ? `${label} - ${childLabel}` : childLabel
    );
  };

  // Partial update of a nested field e.g. `address.town`
  if (segment !== undefined) return childRows(segment, remainingPath, value);

  // Whole nested object
  if (
    config.fields &&
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  ) {
    return Object.entries(value).flatMap(([childField, childValue]) =>
      childRows(childField, [], childValue)
    );
  }

  return [
    {
      updated_field: label ?? '',
      updated_value: (config.formatValue ?? formatUpdatedValue)(value),
    },
  ];
};

function HistoryTable() {
  const location = useLocation();
  const historyPath = location.pathname.split('/');
  const entity_id = historyPath[historyPath.length - 2];
  const collection = getCollectionName(historyPath);

  const { data: historyData, isLoading: historyDataLoading } =
    useGetHistoryEntries(collection, entity_id);

  const flattenedHistoryData = React.useMemo<HistoryFieldRow[]>(() => {
    if (!historyData) {
      return [];
    }
    const fieldsConfig = HISTORY_FIELDS_CONFIG[collection] ?? {};
    return historyData.flatMap((entry) =>
      Object.entries(entry.updated_fields ?? {}).flatMap(([field, value]) =>
        flattenUpdatedField(field.split('.'), value, {
          fields: fieldsConfig,
        }).map((leaf) => ({
          ...entry,
          ...leaf,
        }))
      )
    );
  }, [historyData, collection]);

  const columns = React.useMemo<MRT_ColumnDef<HistoryFieldRow>[]>(() => {
    return [
      {
        header: 'Comment',
        Header: TableHeaderOverflowTip,
        accessorFn: (row) => row.entity_modified_comment,
        // Group by ID so 2 changes with the same comment are grouped separately
        getGroupingValue: (row) => row.id,
        id: 'id',
        filterVariant: COLUMN_FILTER_VARIANTS.string,
        filterFn: COLUMN_FILTER_FUNCTIONS.string,
        columnFilterModeOptions: COLUMN_FILTER_MODE_OPTIONS.string,
        // When grouped, the comment is shown on the main row via GroupedCell, so
        // hide it on the nested leaf rows; when ungrouped (depth 0) show it here.
        Cell: ({ row }) =>
          row.depth === 0 ? (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <OverflowTip sx={{ fontSize: 'inherit' }}>
                {row.original.entity_modified_comment ?? 'No comment'}
              </OverflowTip>
            </Box>
          ) : null,
        size: 450,
        GroupedCell: ({ row }) => {
          return (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',

                width: '100%',
              }}
            >
              <OverflowTip
                disableParagraph
                sx={{
                  fontSize: 'inherit',
                  mx: 0.5,
                }}
              >
                {row.original.entity_modified_comment ?? 'No comment'}
              </OverflowTip>
            </Box>
          );
        },
      },
      {
        header: 'Field',
        Header: TableHeaderOverflowTip,
        accessorFn: (row) => row.updated_field,
        id: 'updated_field',
        filterVariant: COLUMN_FILTER_VARIANTS.string,
        filterFn: COLUMN_FILTER_FUNCTIONS.string,
        columnFilterModeOptions: COLUMN_FILTER_MODE_OPTIONS.string,
        // On the main (grouped) row: show the single change inline, or a
        // click-to-expand count when the entry changed multiple fields.
        AggregatedCell: ({ row }) => {
          const subRows = row.subRows ?? [];
          if (subRows.length === 1) return subRows[0].original.updated_field;
          return (
            <Link
              component="button"
              onClick={() => row.toggleExpanded()}
              sx={{ fontSize: 'inherit' }}
            >
              {subRows.length} changes
            </Link>
          );
        },
        Cell: ({ row }) => row.original.updated_field,
        size: 350,
      },
      {
        header: 'Value',
        Header: TableHeaderOverflowTip,
        accessorFn: (row) => row.updated_value,
        id: 'updated_value',
        filterVariant: COLUMN_FILTER_VARIANTS.string,
        filterFn: COLUMN_FILTER_FUNCTIONS.string,
        columnFilterModeOptions: COLUMN_FILTER_MODE_OPTIONS.string,
        AggregatedCell: ({ row }) => {
          const subRows = row.subRows ?? [];
          if (subRows.length === 1) return subRows[0].original.updated_value;
          return null;
        },
        Cell: ({ row }) => row.original.updated_value,
        size: 350,
      },

      {
        header: 'Modified Time',
        Header: TableHeaderOverflowTip,
        // Returned as a formatted string so the AggregatedCell renders
        // as MRT does not display aggregated cells for non-string accessor values
        accessorFn: (row) =>
          formatDateTimeStrings(row.entity_modified_time, true),
        id: 'entity_modified_time',
        filterVariant: COLUMN_FILTER_VARIANTS.string,
        filterFn: COLUMN_FILTER_FUNCTIONS.string,
        columnFilterModeOptions: COLUMN_FILTER_MODE_OPTIONS.string,
        size: 350,
        enableGrouping: false,
        enableHiding: true,
        AggregatedCell: ({ row }) =>
          formatDateTimeStrings(row.original.entity_modified_time, true),
        Cell: ({ row }) =>
          row.depth === 0
            ? formatDateTimeStrings(row.original.entity_modified_time, true)
            : null,
      },
      {
        header: 'Modified By',
        Header: TableHeaderOverflowTip,
        accessorFn: (row) => row.entity_modified_by,
        id: 'entity_modified_by',
        filterVariant: COLUMN_FILTER_VARIANTS.string,
        filterFn: COLUMN_FILTER_FUNCTIONS.string,
        columnFilterModeOptions: COLUMN_FILTER_MODE_OPTIONS.string,
        AggregatedCell: ({ row }) => row.original.entity_modified_by,
        Cell: ({ row }) =>
          row.depth === 0 ? row.original.entity_modified_by : null,
        size: 350,
      },
      {
        header: 'Operation Type',
        Header: TableHeaderOverflowTip,
        accessorFn: (row) => row.operation_type,
        id: 'operation_type',
        filterVariant: COLUMN_FILTER_VARIANTS.string,
        filterFn: COLUMN_FILTER_FUNCTIONS.string,
        columnFilterModeOptions: COLUMN_FILTER_MODE_OPTIONS.string,
        AggregatedCell: ({ row }) =>
          getOperationTypeName(row.original.operation_type),
        Cell: ({ row }) =>
          row.depth === 0
            ? getOperationTypeName(row.original.operation_type)
            : null,
        size: 250,
      },
    ];
  }, []);

  const noResultsText = 'No results found: Refresh to try again';

  const initialColumnFilterFnState = React.useMemo(() => {
    return getInitialColumnFilterFnState(columns);
  }, [columns]);

  const { preservedState, onPreservedStatesChange } = usePreservedTableState({
    initialState: {
      columnFilterFns: initialColumnFilterFnState,
      pagination: { pageSize: 15, pageIndex: 0 },
      grouping: ['id'],
    },
    storeInUrl: true,
  });

  const table = useMaterialReactTable({
    columns: columns,
    data: flattenedHistoryData ?? [],
    // Features
    enableColumnOrdering: true,
    enableColumnFilterModes: true,
    enableColumnResizing: true,
    enableFacetedValues: true,
    enableRowActions: false,
    enableStickyHeader: true,
    enableRowSelection: false,
    enableDensityToggle: false,
    enableFullScreenToggle: false,
    enableRowVirtualization: false,
    enableColumnVirtualization: false,
    enableGrouping: true,
    enablePagination: true,
    paginateExpandedRows: false,
    // Other settings
    filterFns: customFilterFunctions,
    manualFiltering: false,
    paginationDisplayMode: 'pages',
    positionToolbarAlertBanner: 'bottom',
    autoResetPageIndex: false,
    displayColumnDefOptions: {
      'mrt-row-expand': {
        enableResizing: true,
        size: 100,
      },
    },
    // Localisation
    localization: {
      ...MRT_Localization_EN,
      noRecordsToDisplay: noResultsText,
    },
    // State
    initialState: {
      showColumnFilters: true,
      showGlobalFilter: true,
    },
    state: {
      ...preservedState,
      showProgressBars: historyDataLoading,
    },
    //MRT
    mrtTheme,
    //MUI
    muiTableBodyRowProps: ({ row }) => {
      return {
        component: TableRow,
        'aria-label': `${row.original.id} row`,
      };
    },
    muiTableBodyCellProps: ({ column }) =>
      // The overflow of grouped cells is done manually in the column definition
      (column.id === 'id' && column.getIsGrouped()) ||
      // Ignore MRT rendered cells e.g. expand , spacer etc
      column.id.startsWith('mrt')
        ? {}
        : {
            component: (props: TableCellBaseProps) => {
              return (
                <TableBodyCellOverFlowTip
                  {...({
                    ...props,
                    overFlowTipSx: { width: '25vw' },
                  } as TableCellOverFlowTipProps)}
                />
              );
            },
          },
    muiTablePaperProps: {
      sx: { ...FLEX_CONTAINER_PROPS, minHeight: MINIMUM_TABLE_HEIGHT },
    },
    muiTableContainerProps: { sx: FLEX_TABLE_CONTAINER_PROP },
    muiSearchTextFieldProps: {
      size: 'small',
      variant: 'outlined',
    },
    muiPaginationProps: {
      color: 'secondary',
      rowsPerPageOptions: [15, 30, 45],
      shape: 'rounded',
      variant: 'outlined',
    },
    // Hide expand toggle for rows with a single sub-row
    muiExpandButtonProps: ({ row }) => ({
      sx: { display: (row.subRows?.length ?? 0) <= 1 ? 'none' : undefined },
    }),
    muiDetailPanelProps: {
      sx: {
        '.MuiCollapse-vertical': {
          width: '800px',
        },
      },
    },
    ...onPreservedStatesChange,
    renderTopToolbarCustomActions: ({ table }) => (
      <Button
        startIcon={<ClearIcon />}
        sx={{ mx: '4px' }}
        variant="outlined"
        disabled={preservedState.columnFilters.length === 0}
        onClick={() => {
          table.resetColumnFilters();
        }}
      >
        Clear Filters
      </Button>
    ),
    renderBottomToolbarCustomActions: ({ table }) =>
      displayTableRowCountText(table, flattenedHistoryData, 'History Entries', {
        paddingLeft: '8px',
      }),
  });

  return (
    <>
      <MaterialReactTable table={table} />
    </>
  );
}

export default HistoryTable;
