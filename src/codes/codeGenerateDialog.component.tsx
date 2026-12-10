import { Download, QrCode } from '@mui/icons-material';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel, Radio, RadioGroup, Skeleton,
  Stack,
  Switch,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { ChangeEvent } from 'react';
import handleTransferState from '../handleTransferState';
import { getSvgImageBlob, handleBlobDownload, isRunningInDevelopment } from '../utils.tsx';
import QRCodeLabel from './qrCodeLabel.component.tsx';

export interface CodeGenerateOption {
  label: string;
  value: string;
  defaultRendered: boolean;
}

export interface CodeGenerateDialogProps {
  open: boolean;
  onClose: () => void;
  type: 'item' | 'system';
  entity_id: string;
  label: string;
  options: CodeGenerateOption[];
}

const TextSkeleton = () => (
  <Skeleton
    variant="text"
    width={30}
    height={5}
    animation={false}
    sx={{ bgcolor: 'currentColor' }}
  />
);

const LayoutPicker = (props: {
  layout: 'vertical' | 'horizontal',
  setLayout: (layout: 'vertical' | 'horizontal') => void
}) => {
  const { layout, setLayout } = props;

  const boxStyles = {
    p: 2,
    flexGrow: 1,
    borderRadius: 2,
    border: 1,
    borderColor: 'divider',
    color: 'grey',
    cursor: 'pointer',
    ':has(input:checked)': {
      borderColor: 'primary.main',
      color: 'primary.main',
    },
  };
  const handleChange = (_: ChangeEvent, value: string) => {
    setLayout(value === 'horizontal' ? 'horizontal' : 'vertical');
  }

  return (
    <RadioGroup
      value={layout}
      onChange={handleChange}
      name="code-label-layout-direction"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: 1,
        mt: 1,
        mb: 2,
      }}
    >
      <Box
        component="label"
        role="radio"
        aria-label="vertical"
        sx={boxStyles}
      >
        <Radio value="vertical" sx={{ display: 'none' }} />
        <Stack
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
          }}
        >
          <QrCode color="inherit" fontSize="large" sx={{ mb: 0.4 }} />
          <Stack gap={0.25}>
            <TextSkeleton />
            <TextSkeleton />
            <TextSkeleton />
          </Stack>
        </Stack>
      </Box>
      <Box
        component="label"
        role="radio"
        aria-label="horizontal"
        sx={boxStyles}
      >
        <Radio value="horizontal" sx={{ display: 'none' }} />
        <Stack
          direction="row"
          gap={0.25}
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
          }}
        >
          <QrCode color="inherit" fontSize="large" sx={{ mb: 0.3 }} />
          <Stack gap={0.25}>
            <TextSkeleton />
            <TextSkeleton />
            <TextSkeleton />
          </Stack>
        </Stack>
      </Box>
    </RadioGroup>
  );
}

export const CodeGenerateDialog = (props: CodeGenerateDialogProps) => {
  const { open, onClose, type, entity_id, label, options } = props;
  const [isIconRendered, setIsIconRendered] = React.useState<boolean>(true);
  const [layout, setLayout] = React.useState<'vertical'|'horizontal'>('vertical');
  const [renderedOptions, setRenderedOptions] = React.useState<
    Record<string, boolean>
  >(() =>
    Object.fromEntries(options.map((opt) => [opt.label, opt.defaultRendered]))
  );

  const toggleOption = (label: string, rendered: boolean) =>
    setRenderedOptions((prev) => ({ ...prev, [label]: rendered }));

  const theme = useTheme();
  const isWideScreen = useMediaQuery(theme.breakpoints.up('md'));

  const labelRef = React.useRef<SVGSVGElement | null>(null);

  const filename = `ims-qr-code-${type}-${label}.png`;

  const handleDownload = React.useCallback(() => {
    const svg = labelRef.current;
    if (!svg) {
      return;
    }
    getSvgImageBlob(svg, 4)
      .then((blob) => handleBlobDownload(blob, {}, filename))
      .catch(() =>
        handleTransferState([
          {
            name: 'QR code',
            message: 'Failed to generate the label image, please try again.',
            state: 'error',
          },
        ])
      );
  }, [filename]);

  return (
    <Dialog open={open} maxWidth="md" fullWidth={true}>
      <DialogTitle>Generate QR Code</DialogTitle>
      <DialogContent
        sx={{
          display: 'flex',
          flexDirection: isWideScreen ? 'row' : 'column',
          gap: 3,
        }}
      >
        <Stack alignItems="center" spacing={1} sx={{ flex: 1 }}>
          <Typography variant="h6">Preview</Typography>
          <Box
            sx={{
              display: 'inline-flex',
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
            }}
          >
            <QRCodeLabel
              lines={options.map((opt) => ({
                ...opt,
                rendered: renderedOptions[opt.label],
              }))}
              ref={labelRef}
              showIcon={isIconRendered}
              layout={layout}
              value={
                `${isRunningInDevelopment() 
                    ? window.location.protocol 
                    : 'https:'
                  }//${window.location.host}/code?type=${type}&entity_id=${entity_id}`
            }
            />
          </Box>
        </Stack>
        <Divider
          flexItem
          orientation={isWideScreen ? 'vertical' : 'horizontal'}
        />
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6">Layout</Typography>
          <LayoutPicker layout={layout} setLayout={setLayout} />
          <Typography variant="h6">Options</Typography>
          <Stack>
            <FormControlLabel
              control={
                <Switch
                  checked={isIconRendered}
                  onChange={(event) => setIsIconRendered(event.target.checked)}
                />
              }
              label="Show Icon"
            />
            {options.map((opt) => (
              <FormControlLabel
                key={opt.label}
                control={
                  <Switch
                    checked={renderedOptions[opt.label]}
                    onChange={(e) => toggleOption(opt.label, e.target.checked)}
                  />
                }
                label={`Show ${opt.label}`}
              />
            ))}
          </Stack>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          endIcon={<Download />}
          onClick={handleDownload}
          variant="outlined"
        >
          Download
        </Button>
      </DialogActions>
    </Dialog>
  );
};
