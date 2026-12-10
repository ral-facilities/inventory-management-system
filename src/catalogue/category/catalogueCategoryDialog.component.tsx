import { zodResolver } from '@hookform/resolvers/zod';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import { AxiosError } from 'axios';
import React from 'react';
import { Controller, FieldPath, FormProvider, useForm } from 'react-hook-form';
import z from 'zod';
import {
  AllowedValues,
  APIError,
  CatalogueCategory,
  CatalogueCategoryPost,
  CatalogueCategoryPostProperty,
  CatalogueCategoryProperty,
} from '../../api/api.types';
import {
  usePatchCatalogueCategory,
  usePostCatalogueCategory,
} from '../../api/catalogueCategories';
import {
  FLEX_CONTAINER_PROPS,
  FORM_DIALOG_PROPS,
  TABLE_DIALOG_PROPS,
} from '../../common/consts';
import { CatalogueCategorySchema, RequestType } from '../../form.schemas';
import handleIMS_APIError from '../../handleIMS_APIError';
import handleTransferState from '../../handleTransferState';
import HistoryCommentDialog from '../../history/historyCommentDialog.component';
import { createFormControlWithRootErrorClearing } from '../../utils';
import CatalogueItemsPropertiesTable from './property/catalogueItemPropertiesTable.component';

// Function to convert a list of strings to a list of numbers
export const convertListToNumbers = (values: string[]): number[] => {
  return values.map((value) => parseFloat(value));
};

//-------------------------------------Transform form type to API type----------------------------------
function transformToCatalogueCategoryPost(
  output: z.output<typeof CatalogueCategorySchema>
): CatalogueCategoryPost {
  return {
    name: output.name,
    is_leaf: output.is_leaf,
    ...(output.properties &&
      output.properties.length !== 0 && {
        properties: output.properties.map(transformProperty),
      }),
    modified_comment: output.modified_comment ?? null,
  };
}

function transformProperty(
  property: NonNullable<
    z.output<typeof CatalogueCategorySchema>['properties']
  >[number]
): CatalogueCategoryPostProperty {
  return {
    name: property.name,
    type: property.type,
    ...(property.unit_id && { unit_id: property.unit_id }),
    mandatory: property.mandatory,
    ...(property.allowed_values && {
      allowed_values: transformAllowedValues(property.allowed_values),
    }),
  };
}

export function transformAllowedValues(
  allowedValues: NonNullable<
    z.output<typeof CatalogueCategorySchema>['properties']
  >[number]['allowed_values']
): AllowedValues | undefined {
  if (allowedValues?.type === 'list') {
    return {
      type: 'list',
      values: allowedValues.values.values.map((value) =>
        allowedValues.values.valueType === 'number'
          ? Number(value.value)
          : value.value
      ),
    };
  }
  return undefined;
}

//-------------------------------------Transform API type to form type----------------------------------

export function transformToAddCatalogueCategoryWithPlacementIds(
  input: CatalogueCategory
): z.input<typeof CatalogueCategorySchema> {
  return {
    name: input.name,
    is_leaf: input.is_leaf ? 'true' : 'false',
    properties: input.properties.map(transformPostPropertyToAddProperty),
    modified_comment: null,
  };
}

function transformPostPropertyToAddProperty(
  property: CatalogueCategoryProperty
): NonNullable<z.input<typeof CatalogueCategorySchema>['properties']>[number] {
  const allowedValuesWithId =
    property.allowed_values?.type === 'list'
      ? property.allowed_values.values.map((value) => ({
          av_placement_id: crypto.randomUUID(),
          value: String(value),
        }))
      : undefined;

  const modifiedCatalogueItemProperty: NonNullable<
    z.input<typeof CatalogueCategorySchema>['properties']
  >[number] = {
    name: property.name,
    type: property.type,
    unit_id: property.unit_id ?? undefined,
    mandatory: property.mandatory ? 'true' : 'false',
    cip_placement_id: crypto.randomUUID(),
    allowed_values:
      allowedValuesWithId && allowedValuesWithId.length > 0
        ? {
            type: 'list',
            values: {
              valueType: property.type as 'string' | 'number',
              values: allowedValuesWithId,
            },
          }
        : undefined,
    modified_comment: null,
  };

  return modifiedCatalogueItemProperty;
}

// Using `any` instead of `FieldPath` to avoid circular dependencies
function getProperty<T extends Record<string, unknown>>(
  obj: T,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  key: any
) {
  if (key === undefined) return undefined;

  const keys = key.toString().split('.');
  let current: unknown = obj;

  for (const part of keys) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }

  return current;
}

const formControl = createFormControlWithRootErrorClearing<
  z.input<typeof CatalogueCategorySchema>,
  undefined,
  z.output<typeof CatalogueCategorySchema>
>({
  customCallback: ({ name, errors }) => {
    if (errors && !!getProperty(errors, name)) {
      formControl.clearErrors(
        name as FieldPath<z.input<typeof CatalogueCategorySchema>>
      );
    }
  },
});

export interface CatalogueCategoryDialogProps {
  open: boolean;
  onClose: () => void;
  parentId: string | null;
  selectedCatalogueCategory?: CatalogueCategory;
  resetSelectedCatalogueCategory: () => void;
  requestType: RequestType;
  duplicate?: boolean;
}

const CatalogueCategoryDialog = (props: CatalogueCategoryDialogProps) => {
  const {
    open,
    onClose,
    parentId,
    requestType,
    duplicate,
    selectedCatalogueCategory,
    resetSelectedCatalogueCategory,
  } = props;

  const initialCatalogueCategory: z.input<typeof CatalogueCategorySchema> =
    React.useMemo(() => {
      const emptyCatalogueCategory: z.input<typeof CatalogueCategorySchema> = {
        name: '',
        is_leaf: 'false',
        properties: undefined,
        modified_comment: null,
      };
      if (
        !selectedCatalogueCategory &&
        (requestType === 'post' || !duplicate)
      ) {
        return emptyCatalogueCategory;
      }

      // Only call transformToAddCatalogueCategoryWithPlacementIds if selectedCatalogueCategory is defined
      if (selectedCatalogueCategory) {
        return transformToAddCatalogueCategoryWithPlacementIds(
          selectedCatalogueCategory
        );
      }

      // Add a fallback in case selectedCatalogueCategory is undefined
      return emptyCatalogueCategory;
    }, [requestType, duplicate, selectedCatalogueCategory]);

  const [historyCommentDialog, setHistoryCommentDialog] =
    React.useState<boolean>(false);

  const formMethods = useForm<
    z.input<typeof CatalogueCategorySchema>,
    undefined,
    z.output<typeof CatalogueCategorySchema>
  >({
    formControl,
    resolver: zodResolver(CatalogueCategorySchema),
    defaultValues: initialCatalogueCategory,
  });

  const {
    handleSubmit,
    register,
    formState: { errors },
    watch,
    control,
    setError,
    clearErrors,
    reset,
    setValue,
  } = formMethods;

  const isLeaf = watch(`is_leaf`);

  // Load the values for editing.
  React.useEffect(() => {
    reset(initialCatalogueCategory);
  }, [initialCatalogueCategory, reset]);

  const { mutateAsync: postCatalogueCategory, isPending: isAddPending } =
    usePostCatalogueCategory();
  const { mutateAsync: patchCatalogueCategory, isPending: isEditPending } =
    usePatchCatalogueCategory();

  const handleClose = React.useCallback(() => {
    reset();
    clearErrors();
    onClose();
    resetSelectedCatalogueCategory();
  }, [clearErrors, onClose, reset, resetSelectedCatalogueCategory]);

  const handleAddCatalogueCategory = React.useCallback(
    (data: CatalogueCategoryPost) => {
      postCatalogueCategory(data)
        .then(() => handleClose())
        .catch((error: AxiosError) => {
          const response = error.response?.data as APIError;
          if (response && error.response?.status === 409) {
            setError('name', {
              message:
                'A catalogue category with the same name already exists within the same parent catalogue category. Please enter a different name.',
            });
            return;
          }

          handleIMS_APIError(error);
        });
    },
    [handleClose, postCatalogueCategory, setError]
  );

  const handleEditCatalogueCategory = React.useCallback(
    (data: CatalogueCategoryPost) => {
      if (selectedCatalogueCategory) {
        const isNameUpdated = data.name !== selectedCatalogueCategory?.name;

        if (
          selectedCatalogueCategory.id && // Check if id is present
          isNameUpdated // Check if any of these properties have been updated
        ) {
          // Only call editCatalogueCategory if id is present and at least one of the properties has been updated
          patchCatalogueCategory({
            id: selectedCatalogueCategory.id,
            catalogueCategory: {
              name: data.name,
              modified_comment: data.modified_comment,
            },
          })
            .then(() => {
              handleTransferState([
                {
                  name: data.name,
                  message: `Successfully updated Catalogue Category name to ${data.name}`,
                  state: 'success',
                },
              ]);
            })
            .catch((error: AxiosError) => {
              const response = error.response?.data as APIError;
              if (response && error.response?.status === 409) {
                setError('name', {
                  message:
                    'A catalogue category with the same name already exists within the same parent catalogue category. Please enter a different name.',
                });
                return;
              }

              handleIMS_APIError(error);
            });
        } else
          setError('name', {
            message:
              'There have been no changes made. Please change the name field value or press Close.',
          });
      }
    },
    [selectedCatalogueCategory, patchCatalogueCategory, setError]
  );

  const onSubmit = React.useCallback(
    (data: z.output<typeof CatalogueCategorySchema>, allowSubmit: boolean) => {
      if (!allowSubmit) {
        setHistoryCommentDialog(true);
        return;
      }

      const transformedData = transformToCatalogueCategoryPost(data);

      if (requestType === 'patch') {
        handleEditCatalogueCategory(transformedData);
      } else {
        handleAddCatalogueCategory({
          ...transformedData,
          ...(parentId && { parent_id: parentId }),
        });
      }
    },
    [
      handleAddCatalogueCategory,
      handleEditCatalogueCategory,
      parentId,
      requestType,
    ]
  );

  return (
    <Dialog
      open={open}
      {...(isLeaf === 'true' ? TABLE_DIALOG_PROPS : FORM_DIALOG_PROPS)}
    >
      <DialogTitle>
        {requestType === 'patch'
          ? 'Edit Catalogue Category'
          : 'Add Catalogue Category'}
      </DialogTitle>
      <DialogContent sx={{ height: '100%' }}>
        <Stack
          spacing={1}
          sx={{
            width: '100%',
            height: 'inherit',
            overflow: 'auto',
          }}
        >
          <Grid
            container
            sx={{ marginTop: '8px !important', alignItems: 'center' }}
          >
            <Grid size={requestType === 'patch' ? 10 : 12}>
              <TextField
                id="catalogue-category-name-input"
                label="Name"
                required
                sx={{ marginTop: 1, paddingRight: 1 }}
                {...register('name')}
                error={!!errors.name}
                helperText={errors.name?.message}
                fullWidth
              />
            </Grid>
            {requestType === 'patch' && (
              <Grid
                sx={{
                  alignItems: 'center',
                  marginTop: '8px',
                  justifyContent: 'center',
                  paddingLeft: 2,
                }}
                size={2}
              >
                <Button
                  size="large"
                  variant="outlined"
                  sx={{ width: '75%', mx: 1 }}
                  onClick={handleSubmit((data) => onSubmit(data, false))}
                  disabled={
                    isEditPending ||
                    isAddPending ||
                    Object.values(errors).length !== 0
                  }
                  endIcon={
                    isAddPending || isEditPending ? (
                      <CircularProgress size={20} />
                    ) : null
                  }
                >
                  Continue
                </Button>
              </Grid>
            )}
          </Grid>
          <Box>
            <Controller
              control={control}
              name="is_leaf"
              render={({ field: { value, onChange } }) => (
                <FormControl
                  disabled={requestType === 'patch'}
                  sx={{ margin: '8px' }}
                >
                  <FormLabel
                    id="controlled-radio-buttons-group"
                    sx={{ fontWeight: 'bold' }}
                    disabled={false}
                  >
                    Catalogue Directory Content
                  </FormLabel>
                  <RadioGroup
                    aria-labelledby="controlled-radio-buttons-group"
                    name="controlled-radio-buttons-group"
                    value={value}
                    onChange={(_event, value) => {
                      onChange(value);
                      if (value === 'true') setValue('properties', []);
                    }}
                  >
                    <FormControlLabel
                      value="false"
                      control={<Radio />}
                      label="Catalogue Categories"
                    />
                    <FormControlLabel
                      value="true"
                      control={<Radio />}
                      label="Catalogue Items"
                    />
                  </RadioGroup>
                </FormControl>
              )}
            />
          </Box>
          {isLeaf === 'true' && (
            <>
              <Divider sx={{ minWidth: '700px' }} />
              <Box
                sx={{
                  paddingLeft: 1,
                  ...FLEX_CONTAINER_PROPS,
                  minHeight: '500px',
                }}
              >
                <Typography variant="h6">Catalogue Item Properties</Typography>
                <Box
                  sx={{
                    mt: 1,
                    ...FLEX_CONTAINER_PROPS,
                  }}
                >
                  <FormProvider {...formMethods}>
                    <CatalogueItemsPropertiesTable
                      requestType={requestType}
                      catalogueCategory={selectedCatalogueCategory}
                    />
                  </FormProvider>
                </Box>
              </Box>
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ flexDirection: 'column', padding: '0px 24px' }}>
        <Box
          sx={{ display: 'flex', alignItems: 'center', width: '100%' }}
        ></Box>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            width: '100%',
            my: 2,
          }}
        >
          <Button
            variant="outlined"
            sx={{ width: requestType === 'patch' ? '100%' : '50%', mx: 1 }}
            onClick={handleClose}
          >
            {requestType === 'post' ? 'Cancel' : 'Close'}
          </Button>
          {requestType === 'post' && (
            <Button
              variant="outlined"
              sx={{ width: '50%', mx: 1 }}
              onClick={handleSubmit((data) => onSubmit(data, false))}
              disabled={
                isEditPending ||
                isAddPending ||
                Object.values(errors).length !== 0
              }
              endIcon={
                isAddPending || isEditPending ? (
                  <CircularProgress size={20} />
                ) : null
              }
            >
              Continue
            </Button>
          )}
        </Box>
      </DialogActions>
      <HistoryCommentDialog
        open={historyCommentDialog}
        onSubmit={(event) => {
          setHistoryCommentDialog(false);
          handleSubmit((data) => onSubmit(data, true))(event);
        }}
        onChange={register('modified_comment')}
        onCancel={() => {
          setHistoryCommentDialog(false);
        }}
        action={requestType === 'post' ? 'adding' : 'editing'}
        entityTypeName={'Catalogue Category'}
      />
    </Dialog>
  );
};

CatalogueCategoryDialog.displayName = 'CatalogueCategoryDialog';

export default CatalogueCategoryDialog;
