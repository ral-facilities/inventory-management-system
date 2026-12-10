import ClearIcon from '@mui/icons-material/Clear';
import HistoryIcon from '@mui/icons-material/History';
import {
  Box,
  Button,
  capitalize,
  IconButton,
  Link,
  Tooltip,
  TableCellBaseProps,
  TableRow,
} from '@mui/material';
import {
  MRT_ColumnDef,
  MRT_TableInstance,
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
import { useGetCatalogueCategory } from '../api/catalogueCategories.tsx';
import { useGetCatalogueItem } from '../api/catalogueItems.tsx';
import { useGetItem } from '../api/items.tsx';
import { HistoryEntry } from '../api/api.types.tsx';
import { useLocation } from 'react-router';
import {
  HISTORY_FIELDS_CONFIG,
  HistoryFieldConfig,
} from './historyTableConfig.component.tsx';

export const formatUpdatedValue = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(formatUpdatedValue).join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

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

type HistoryFieldLeaf = { updated_field: string; updated_value: string };

type HistoryFieldRow = HistoryEntry &
  HistoryFieldLeaf & {
    previous_value?: string;
  };

const FIELD_COLUMN_ID = 'updated_field';
const DEFAULT_GROUPING = ['id'];

const showAllFieldValues = (
  table: MRT_TableInstance<HistoryFieldRow>,
  field: string
) => {
  table.setColumnFilterFns((filterFns) => ({
    ...filterFns,
    [FIELD_COLUMN_ID]: 'equals',
  }));
  table.setColumnFilters((filters) => [
    ...filters.filter((filter) => filter.id !== FIELD_COLUMN_ID),
    { id: FIELD_COLUMN_ID, value: field },
  ]);
  table.setGrouping([]);
  table.setPageIndex(0);
};

const FieldHistoryButton = ({
  field,
  table,
}: {
  field: string;
  table: MRT_TableInstance<HistoryFieldRow>;
}) => (
  <Tooltip title="View all previous values">
    <IconButton
      size="small"
      aria-label={`View all previous values of ${field}`}
      onClick={(event) => {
        // Prevent toggling the expanded state of the row
        event.stopPropagation();
        showAllFieldValues(table, field);
      }}
    >
      <HistoryIcon fontSize="small" />
    </IconButton>
  </Tooltip>
);

const PreviousValueCell = ({
  row,
  table,
}: {
  row: HistoryFieldRow;
  table: MRT_TableInstance<HistoryFieldRow>;
}) =>
  row.previous_value === undefined ? null : (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
      <Box component="span" sx={{ color: 'text.secondary' }}>
        {row.previous_value}
      </Box>
      <FieldHistoryButton field={row.updated_field} table={table} />
    </Box>
  );

// Used for parsing array elements, allows us to customise how properties are labelled
type GetElementName = (index: number) => string | undefined;

// Recursively converts an updated field into the rows to display based on the
// config. Nested fields are labelled `Parent - Child` (e.g. `Address - Town`)
// and array elements by their current name (e.g. `Property (Resolution) - Unit`),
// or just their array position if name is unknown (e.g. `Property 1 - Unit`)
const flattenUpdatedField = (
  path: string[],
  value: unknown,
  config: HistoryFieldConfig | undefined,
  label?: string,
  getElementName?: GetElementName
): HistoryFieldLeaf[] => {
  if (!config || config.hidden) return [];

  const [segment, ...remainingPath] = path;

  // Array element e.g. `properties.0`
  if (config.items) {
    const toElementRows = (
      index: number,
      elementValue: unknown,
      rest: string[]
    ) => {
      const elementLabel = config.items?.label ?? label;
      const elementName = getElementName?.(index);
      return flattenUpdatedField(
        rest,
        elementValue,
        config.items,
        elementName
          ? `${elementLabel} (${elementName})`
          : `${elementLabel} ${index + 1}`
      );
    };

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
      label ? `${label} - ${childLabel}` : childLabel,
      getElementName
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

  // Following use the cached query as this component renders as a child of their
  // respective router loaders
  const { data: catalogueCategory } = useGetCatalogueCategory(
    collection === 'catalogue_categories' ? entity_id : null
  );
  const { data: catalogueItem } = useGetCatalogueItem(
    collection === 'catalogue_items' ? entity_id : undefined
  );
  const { data: item } = useGetItem(collection === 'items' ? entity_id : null);

  const currentProperties = (catalogueCategory ?? catalogueItem ?? item)
    ?.properties;

  const [flattenedHistoryData, setFlattenedHistoryData] = React.useState<
    HistoryFieldRow[]
  >([]);

  React.useEffect(() => {
    if (!historyDataLoading && historyData) {
      const fieldsConfig = HISTORY_FIELDS_CONFIG[collection] ?? {};
      const getPropertyName: GetElementName = (index) =>
        currentProperties?.[index]?.name;

      const rows: HistoryFieldRow[] = historyData.flatMap((entry) =>
        Object.entries(entry.updated_fields ?? {}).flatMap(([field, value]) =>
          flattenUpdatedField(
            field.split('.'),
            value,
            { fields: fieldsConfig },
            undefined,
            getPropertyName
          ).map((leaf) => ({ ...entry, ...leaf }))
        )
      );

      // This works well, it is not expected that a single entity has 100s of edits,
      // especially given movements are filtered out above
      const latestValues = new Map<string, string>();
      for (let i = rows.length - 1; i >= 0; i--) {
        rows[i].previous_value = latestValues.get(rows[i].updated_field);
        latestValues.set(rows[i].updated_field, rows[i].updated_value);
      }

      setFlattenedHistoryData(rows);
    }
  }, [historyDataLoading, historyData, collection, currentProperties]);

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
        id: FIELD_COLUMN_ID,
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
        header: 'New Value',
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
        header: 'Previous Value',
        Header: TableHeaderOverflowTip,
        accessorFn: (row) => row.previous_value ?? '',
        id: 'previous_value',
        filterVariant: COLUMN_FILTER_VARIANTS.string,
        filterFn: COLUMN_FILTER_FUNCTIONS.string,
        columnFilterModeOptions: COLUMN_FILTER_MODE_OPTIONS.string,
        enableGrouping: false,
        AggregatedCell: ({ row, table }) => {
          const subRows = row.subRows ?? [];
          if (subRows.length !== 1) return null;
          return <PreviousValueCell row={subRows[0].original} table={table} />;
        },
        Cell: ({ row, table }) => (
          <PreviousValueCell row={row.original} table={table} />
        ),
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
      grouping: DEFAULT_GROUPING,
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

  // Regroup by comment once the field (or any other) filter is cleared
  const fieldFilterValue = preservedState.columnFilters.find(
    (filter) => filter.id === FIELD_COLUMN_ID
  )?.value;
  const previousFieldFilterValue = React.useRef(fieldFilterValue);
  React.useEffect(() => {
    if (
      previousFieldFilterValue.current !== undefined &&
      fieldFilterValue === undefined &&
      preservedState.grouping.length === 0
    )
      table.setGrouping(DEFAULT_GROUPING);
    previousFieldFilterValue.current = fieldFilterValue;
  }, [fieldFilterValue, preservedState.grouping.length, table]);

  return (
    <>
      <MaterialReactTable table={table} />
    </>
  );
}

export default HistoryTable;
