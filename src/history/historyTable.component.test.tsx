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
    expect(screen.getByText('New Value')).toBeInTheDocument();
    expect(screen.getByText('Previous Value')).toBeInTheDocument();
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

    await waitFor(() =>
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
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

    expect(screen.queryByText('Manufacturer A')).not.toBeInTheDocument();
    expect(screen.queryByText('http://example.com')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '8 changes' }));
    expect(screen.getByText('Manufacturer A')).toBeInTheDocument();
    expect(screen.getByText('http://example.com')).toBeInTheDocument();
  });

  it('shows the previous value of each field', async () => {
    createView('/manufacturers/1/history');
    await waitFor(() => {
      expect(
        screen.getByText('Telephone number has changed')
      ).toBeInTheDocument();
    });

    // Telephone change shows the value from the manufacturer creation
    expect(screen.getByText('07565848959')).toBeInTheDocument();
    expect(screen.getByText('07334893348')).toBeInTheDocument();
    // URL change shows the value from the previous URL change
    expect(screen.getByText('https://manufacturer-a.com')).toBeInTheDocument();
    expect(screen.getByText('http://manufacturer-a.com')).toBeInTheDocument();
  });

  const expectAllTelephoneValues = async () => {
    // Every value of the field is listed newest first in its own row
    const values = ['07700900123', '07565848959', '07334893348'];
    await waitFor(() => {
      expect(screen.getAllByText('Telephone')).toHaveLength(3);
    });
    const valueCells = values.map((value) => screen.getAllByText(value)[0]);
    valueCells
      .slice(1)
      .forEach((cell, index) =>
        expect(
          valueCells[index].compareDocumentPosition(cell) &
            Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy()
      );
    expect(screen.queryByText('Address has changed')).not.toBeInTheDocument();
    // Ungrouped, so there are no grouped rows
    expect(
      screen.queryByRole('button', { name: /changes/ })
    ).not.toBeInTheDocument();
  };

  it('shows all values of a field from the previous value column and regroups when cleared', async () => {
    createView('/manufacturers/1/history');
    await waitFor(() => {
      expect(
        screen.getByText('Telephone number has changed')
      ).toBeInTheDocument();
    });

    const button = screen.getByRole('button', {
      name: 'View all previous values of Telephone',
    });
    await user.hover(button);
    expect(
      await screen.findByRole('tooltip', { name: 'View all previous values' })
    ).toBeInTheDocument();
    await user.click(button);

    await expectAllTelephoneValues();

    await user.click(screen.getByRole('button', { name: 'Clear Filters' }));
    expect(
      await screen.findByRole('button', { name: '8 changes' })
    ).toBeInTheDocument();
    expect(screen.getByText('Address has changed')).toBeInTheDocument();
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

    // Partial updates of a single property field
    expect(screen.getAllByText('Property (Resolution) - Name')).toHaveLength(2);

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

    // Partial updates of a single property field
    expect(screen.getAllByText('Property (Resolution) - Value')).toHaveLength(
      2
    );
    // Also shown as the previous value of the next change
    expect(screen.getAllByText('12')).toHaveLength(2);
    expect(screen.getByText('14')).toBeInTheDocument();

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
