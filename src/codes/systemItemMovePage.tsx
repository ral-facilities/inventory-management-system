import BaseLayoutHeader from '../common/baseLayoutHeader.component.tsx';
import { Box, Button, Typography } from '@mui/material';
import { CameraAltOutlined, QrCode } from '@mui/icons-material';

export interface SystemItemMovePageProps {

}

const SystemItemMovePage = (props: SystemItemMovePageProps) => {
  const {} = props;

  return (
    <BaseLayoutHeader homeLocation="Systems">
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          alignSelf: 'center',
          gap: 4,
          height: '100%',
          maxWidth: 500,
          px: 5,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            gap: 1,
          }}
        >
          <QrCode sx={{ width: 60, height: 60 }} />
          <Typography component="p" align="center">
            Scan or enter the barcode/QR code on the item(s) you wish to move.
          </Typography>
        </Box>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            gap: 1,
          }}
        >
          <Button
            variant="contained"
            startIcon={<CameraAltOutlined />}
            fullWidth
          >
            Scan Item
          </Button>
        </Box>
      </Box>
    </BaseLayoutHeader>
  );
};

export default SystemItemMovePage;