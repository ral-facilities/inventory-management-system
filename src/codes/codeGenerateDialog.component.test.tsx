import { RenderResult, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import handleTransferState from '../handleTransferState';
import { renderComponentWithRouterProvider } from '../testUtils';
import {
  CodeGenerateDialog,
  CodeGenerateDialogProps,
} from './codeGenerateDialog.component';

vi.mock('../handleTransferState');

/** jsdom never decodes images or draws to canvases, so downloading the label is faked */
const mockRasterise = (blob: Blob | null): void => {
  vi.stubGlobal(
    'Image',
    class {
      onload: (() => void) | null = null;
      set src(_src: string) {
        this.onload?.();
      }
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
    (callback) => callback(blob)
  );
};

describe('Code generate dialog component', () => {
  const mockClose = vi.fn();

  const props: CodeGenerateDialogProps = {
    open: true,
    onClose: mockClose,
    type: 'item',
    entity_id: 'KvT2Ox7n',
    label: 'SN-1234',
    options: [
      { label: 'Name', value: 'Widget', defaultRendered: false },
      { label: 'Serial Number', value: 'SN-1234', defaultRendered: true },
      { label: 'Asset Number', value: 'AN-5678', defaultRendered: false },
    ],
  };

  const createView = (
    overrides: Partial<CodeGenerateDialogProps> = {}
  ): RenderResult =>
    renderComponentWithRouterProvider(
      <CodeGenerateDialog {...props} {...overrides} />
    );

  const getLabel = () => screen.getByRole('img', { name: 'QR code' });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shows a switch for the icon and each option, set from its default', () => {
    createView();

    expect(screen.getByRole('checkbox', { name: 'Show Icon' })).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Show Serial Number' })
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Show Name' })
    ).not.toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Show Asset Number' })
    ).not.toBeChecked();
    expect(
      screen.getByRole('heading', { name: 'Options' })
    ).toBeInTheDocument();
  });

  it('renders only the label lines that are switched on', () => {
    createView();

    expect(getLabel()).toHaveTextContent('Serial Number: SN-1234');
    expect(getLabel()).not.toHaveTextContent('Name:');
  });

  it('updates the label as lines are switched on and off', async () => {
    const user = userEvent.setup();
    createView();

    await user.click(screen.getByRole('checkbox', { name: 'Show Name' }));

    expect(getLabel()).toHaveTextContent('Name: Widget');

    await user.click(
      screen.getByRole('checkbox', { name: 'Show Serial Number' })
    );

    expect(getLabel()).not.toHaveTextContent('Serial Number:');
  });

  it('shows the icon in the middle of the QR code while it is switched on', async () => {
    const user = userEvent.setup();
    createView();

    // The icon is an SVG <image> element, which testing library exposes no role for, so it can only
    // be reached through the QR code element and a node query selector
    // eslint-disable-next-line testing-library/no-node-access
    const getIcon = () => getLabel().querySelector('image');

    expect(getIcon()).toHaveAttribute(
      'href',
      expect.stringMatching(/^data:image\/png/)
    );

    await user.click(screen.getByRole('checkbox', { name: 'Show Icon' }));

    expect(getIcon()).not.toBeInTheDocument();
  });

  it('truncates a label line too long to fit on a vertical label', () => {
    createView({
      options: [
        {
          label: 'Name',
          value:
            'The very long name of an entity which will not fit on a printed label',
          defaultRendered: true,
        },
      ],
    });

    expect(getLabel()).toHaveTextContent(/^Name: The very long name.*…$/);
    expect(getLabel().textContent!.length).toBeLessThanOrEqual(38);
  });

  it('does not truncate a long label line on a horizontal label', async () => {
    const user = userEvent.setup();
    const name =
      'The very long name of an entity will fit on a horizontal printed label';
    createView({
      options: [{ label: 'Name', value: name, defaultRendered: true }],
    });

    await user.click(screen.getByRole('radio', { name: 'horizontal' }));

    expect(getLabel()).toHaveTextContent(name);
  });

  it('encodes a different code for a different entity', () => {
    // The QR code modules are drawn as a path, so the encoded link is not readable directly
    const { unmount } = createView({ entity_id: 'first' });
    const first = getLabel().innerHTML;
    unmount();

    createView({ entity_id: 'second' });

    expect(getLabel().innerHTML).not.toEqual(first);
  });

  it('downloads the label as an image named after the type and label', async () => {
    const user = userEvent.setup();
    mockRasterise(new Blob(['image'], { type: 'image/png' }));
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    createView();

    await user.click(screen.getByRole('button', { name: 'Download' }));

    await waitFor(() => expect(clickSpy).toHaveBeenCalledTimes(1));
    const link = clickSpy.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe('ims-qr-code-item-SN-1234.png');
  });

  it('names the download after a system', async () => {
    const user = userEvent.setup();
    mockRasterise(new Blob(['image'], { type: 'image/png' }));
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    createView({ type: 'system', label: 'Storage 1' });

    await user.click(screen.getByRole('button', { name: 'Download' }));

    await waitFor(() => expect(clickSpy).toHaveBeenCalledTimes(1));
    const link = clickSpy.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe('ims-qr-code-system-Storage 1.png');
  });

  it('reports an error when the label cannot be encoded as an image', async () => {
    const user = userEvent.setup();
    mockRasterise(null);
    createView();

    await user.click(screen.getByRole('button', { name: 'Download' }));

    await waitFor(() =>
      expect(handleTransferState).toHaveBeenCalledWith([
        {
          name: 'QR code',
          message: expect.any(String),
          state: 'error',
        },
      ])
    );
  });

  it('closes the dialog without downloading the label', async () => {
    const user = userEvent.setup();
    createView();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(mockClose).toHaveBeenCalled();
  });
});
