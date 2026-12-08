import { screen, waitFor } from '@testing-library/react';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { renderComponentWithRouterProvider } from '../testUtils';
import HistoryTable from './historyTable.component';
import { URLPathKeyType } from '../paths';

describe('History Table', () => {
  let user: UserEvent;
  beforeEach(() => {
    user = userEvent.setup();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const createView = (
    path: string,
    urlPathKey: URLPathKeyType = 'manufacturerHistory'
  ) => {
    return renderComponentWithRouterProvider(
      <HistoryTable />,
      urlPathKey,
      path
    );
  };

  it('renders table headers correctly', async () => {
    createView('/manufacturers/1/history');

    await waitFor(() => {
      expect(screen.getAllByText('Comment')).toHaveLength(2);
    });
    expect(screen.getByText('Field')).toBeInTheDocument();
    expect(screen.getByText('Value')).toBeInTheDocument();
    expect(screen.getByText('Modified Time')).toBeInTheDocument();
    expect(screen.getByText('Operation Type')).toBeInTheDocument();
  });

  it('renders table data correctly', async () => {
    const view = createView('/manufacturers/1/history');
    await waitFor(() => {
      expect(screen.getByText('No comment')).toBeInTheDocument();
    });

    // Ripples sometimes appear here, they seem to only be present on WSL and not on VMs & CI - wait for them to go
    // away so local tests don't interfere
    await waitFor(() =>
      // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
      expect(view.container.querySelector('.MuiTouchRipple-child')).toBeNull()
    );

    await waitFor(() => {
      expect(
        screen.getByText('Telephone number has changed')
      ).toBeInTheDocument();
    });

    expect(view.asFragment()).toMatchSnapshot();
  }, 10000);

  it('renders no results correctly', async () => {
    const view = createView('/manufacturers/4/history');
    await waitFor(() => {
      expect(
        screen.getByText('No results found: Refresh to try again')
      ).toBeInTheDocument();
    });

    expect(view.asFragment()).toMatchSnapshot();
  });

  it('expands grouped row with multiple updated fields', async () => {
    createView('/manufacturers/1/history');
    await waitFor(() => {
      expect(screen.getByText('No comment')).toBeInTheDocument();
    });

    expect(screen.queryByText('URL')).not.toBeInTheDocument();
    expect(screen.queryByText('http://example.com')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '8 changes' }));
    expect(screen.getByText('URL')).toBeInTheDocument();
    expect(screen.getByText('http://example.com')).toBeInTheDocument();
  });

  it('correctly renders numeric values not as dates', async () => {
    createView('/manufacturers/5/history');

    await waitFor(() => {
      expect(screen.getByText('93606')).toBeInTheDocument();
    });
    expect(screen.getByText('Telephone')).toBeInTheDocument();
  });

  it('correctly displays category properties', async () => {
    createView('/catalogue/4/history', 'catalogueCategoryHistory');

    await waitFor(() => {
      expect(
        screen.getByText('Updated property constraints')
      ).toBeInTheDocument();
    });

    // Partial update of a single property field
    expect(
      screen.getByText('Property (Resolution) - Name')
    ).toBeInTheDocument();

    // Partial update of multiple property fields
    await user.click(screen.getAllByRole('button', { name: '2 changes' })[0]);
    expect(
      screen.getByText('Property (Frame Rate) - Mandatory')
    ).toBeInTheDocument();
    expect(screen.getByText('Yes')).toBeInTheDocument();
    expect(
      screen.getByText('Property (Frame Rate) - Allowed Values')
    ).toBeInTheDocument();
    expect(screen.getByText('10, 20, 30')).toBeInTheDocument();
  });

  it('correctly displays item properties', async () => {
    createView('/catalogue/4/items/1/items/KvT2Ox7n/history', 'itemHistory');

    await waitFor(() => {
      expect(screen.getByText('Updated the resolution')).toBeInTheDocument();
    });

    // Partial update of a single property field
    expect(
      screen.getByText('Property (Resolution) - Value')
    ).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();

    // Whole properties array on creation
    await user.click(screen.getByRole('button', { name: '9 changes' }));
    expect(screen.getByText('Serial Number')).toBeInTheDocument();
    expect(
      screen.getByText('Property (Resolution) - Name')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Property (Resolution) - Unit')
    ).toBeInTheDocument();
    expect(screen.getByText('megapixels')).toBeInTheDocument();
    expect(
      screen.getByText('Property (Frame Rate) - Name')
    ).toBeInTheDocument();
    expect(screen.getByText('CMOS')).toBeInTheDocument();
    expect(screen.queryByText(/_id/)).not.toBeInTheDocument();
  });
});
