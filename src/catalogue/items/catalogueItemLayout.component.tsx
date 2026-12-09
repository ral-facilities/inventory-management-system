import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import React from 'react';
import { Outlet, useLocation, useParams } from 'react-router';
import { useGetCatalogueItem } from '../../api/catalogueItems';
import { APISettingsContext } from '../../apiConfigProvider.component';
import { FLEX_CONTAINER_PROPS } from '../../common/consts';
import CriticalityTooltipIcon from '../../common/criticalityTooltipIcon.component';
import { useAppSelector } from '../../state/hook';
import { selectCriticality } from '../../state/slices/criticalitySlice';
import { criticalityHeaderStyle } from '../../utils';
import { getCICriticalityLabel } from './catalogueItemsTable.component';

function CatalogueItemLayout() {
  const { catalogue_item_id: catalogueItemId, item_id: itemId } = useParams();

  const { data: catalogueItem } = useGetCatalogueItem(catalogueItemId);
  const location = useLocation();
  const { isCriticalMode } = useAppSelector(selectCriticality);
  const apiSettings = React.useContext(APISettingsContext);
  const isSparesDefinitionDefined = !!apiSettings.spares;

  const showFlagged = catalogueItem?.is_flagged ?? null;

  const getPageSubtitle = () => {
    // Check for individual item detail page (has item_id param)
    if (itemId) {
      return 'Item Details';
    }
    // Check for items list page (ends with /items or /items/)
    if (location.pathname.match(/\/items\/?$/)) {
      return 'Items';
    }
    return null;
  };

  const subtitle = getPageSubtitle();

  return (
    <Box sx={{ ...FLEX_CONTAINER_PROPS, overflow: 'auto' }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          p: 1,
          gap: 0.5,
        }}
      >
        <Box
          sx={(theme) => ({
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',

            width: '100%',
            gap: 1,
            padding: 1,
            ...(isCriticalMode &&
              isSparesDefinitionDefined &&
              criticalityHeaderStyle({ theme, showFlagged })),
          })}
        >
          {isCriticalMode && isSparesDefinitionDefined && (
            <CriticalityTooltipIcon
              label={getCICriticalityLabel(showFlagged)}
              showFlagged={showFlagged}
            />
          )}
          {!location.pathname.includes('history') && (
            <>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 'bold',
                  wordWrap: 'break-word',
                }}
              >
                {catalogueItem?.name}
              </Typography>
              {subtitle && (
                <Typography
                  variant="h6"
                  color="text.secondary"
                  sx={{
                    fontWeight: 'bold',
                    alignItems: 'center',
                  }}
                >
                  ({subtitle})
                </Typography>
              )}
            </>
          )}
        </Box>
      </Box>
      <Outlet />
    </Box>
  );
}

export default CatalogueItemLayout;
