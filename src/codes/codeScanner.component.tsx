import { Scanner, IDetectedBarcode } from '@yudiel/react-qr-scanner';
import { Box, Dialog, Drawer, SwipeableDrawer } from '@mui/material';
import React from 'react';
import { CodeContentSchema } from './codeContent.schema.tsx';
import type { Item, System } from '../api/api.types.tsx';
import { getSystem } from '../api/systems.tsx';
import { getItem } from '../api/items.tsx';

// Purely for typing to ensure that if a filter is passed, the selection callback only uses that type
type EntityFor<F extends 'item' | 'system'> = F extends 'item' ? Item : System;

export interface CodeScannerProps<F extends 'item' | 'system' = 'item' | 'system'> {
  onSelection: (entity: EntityFor<F>) => void;
  filter?: F;
  disableConfirmationDialog?: boolean;
}

const CodeScanner = (props: CodeScannerProps) => {
  const { filter, disableConfirmationDialog, onSelection } = props;

  const [isScannerPaused, setIsScannerPaused] = React.useState<boolean>(false);
  const [scannerState, setScannerState] = React.useState<
    'loading' | 'success' | 'error'
  >('loading');
  const [isConfirmationDialogOpen, setIsConfirmationDialogOpen] = React.useState<boolean>(false);

  const handleScan = async (detectedCodes: IDetectedBarcode[]) => {
    const scannedCode = detectedCodes[0];
    setScannerState('loading');

    try {
      const redirectUrl = new URL(scannedCode.rawValue);
      const { entity_id, type } = CodeContentSchema.parse(
        Object.fromEntries(redirectUrl.searchParams)
      );
      if (filter && filter !== type) {
        throw new Error(`Entity is not a ${filter}`);
      }

      switch (type) {
        case 'system': {
          const systemData = await getSystem(entity_id);
          if (disableConfirmationDialog) {
            onSelection(systemData);
          }
          break;
        }
        case 'item': {
          const itemData = await getItem(entity_id);
          if (disableConfirmationDialog) {
            onSelection(itemData);
          }
          break;
        }
      }

      setScannerState('success');
      setIsScannerPaused(true);
    } catch (e) {
      console.error(e);
      setScannerState('error');
    }
  }

  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
      }}
    >
      <Scanner
        onScan={handleScan}
        onError={(error) => console.error(error?.message)}
        sound={false}
        paused={isScannerPaused}
        // components={{
        //   tracker: drawDetectedBox,
        // }}
      />
      <Drawer
        open={isConfirmationDialogOpen}
        onClose={() => setIsConfirmationDialogOpen(false)}
      >

      </Drawer>
    </Box>
  );
};

export default CodeScanner;