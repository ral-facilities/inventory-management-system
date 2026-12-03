import { HttpResponse } from 'msw';

const itemBackendErrorMessage = {
  IMSIngestAPIVersion: {
    apiMessage:
      "Unable to find the custom document property 'IMSIngestAPIVersion' in the workbook properties",
    uiMessage:
      'This spreadsheet appears to be corrupted or invalid. Please download a new template and copy your data into it before trying again.',
  },

  InvalidSpreadsheetFile: {
    apiMessage: 'File given is not a valid spreadsheet',
    uiMessage:
      'This spreadsheet appears to be corrupted or invalid. Please download a new template and copy your data into it before trying again.',
  },

  FileTypeMismatch: {
    apiMessage:
      'File does not contain the correct extension or content type do not match',
    uiMessage: 'File extension does not match content type.',
  },

  UnsupportedFileExtension: {
    apiMessage: 'File extension is not supported',
    uiMessage: 'File type not supported.',
  },

  MissingEntity: {
    apiMessage: 'The specified system does not exist',
    uiMessage:
      'The selected system no longer exists or is invalid. Please navigate to a valid system and try again.',
  },

  InvalidItemData: {
    apiMessage: 'Invalid item data',
    uiMessage:
      'The uploaded spreadsheet contains invalid item data. Please upload the file again to view the validation errors, correct them in the spreadsheet, and then try again.',
  },

  TooManyItems: {
    apiMessage:
      'Too many items in spreadsheet. Found 1050 but only a maximum of 1000 can be processed at once.',
    uiMessage:
      'Your spreadsheet contains too many items. The maximum allowed is 1000. Please reduce the number of rows and try again.',
  },

  MaximumAllowedItems: {
    apiMessage:
      'Too many items in spreadsheet. Found 1050 but only a maximum can be processed at once.',
    uiMessage:
      'Unable to determine maximum allowed items. Please contact the system administrator.',
  },

  TemplateVersionMismatch: {
    apiMessage:
      'Spreadsheet was created by IMS Ingest API v1 which is incompatible with the current version',
    uiMessage:
      'This spreadsheet was created using an outdated or incompatible template. Please download the latest template and copy your data into it before trying again.',
  },

  MissingSheet: {
    apiMessage: "Unable to find the 'Items Template' sheet in the workbook",
    uiMessage:
      'This spreadsheet appears to be corrupted or invalid. Please download a new template and copy your data into it before trying again.',
  },

  ColumnsModified: {
    apiMessage:
      'The columns within the template are either out of date or have been modified. Please generate a new template.',
    uiMessage:
      'The columns in this spreadsheet are outdated or have been modified. Please download a new template and copy your data into it before trying again.',
  },
  InvalidSpreadsheetError: {
    apiMessage: 'Spreadsheet contents has errors',
    uiMessage:
      'This spreadsheet appears to be corrupted or invalid. Please download a new template and copy your data into it before trying again.',
  },
};

interface ItemIngestEndpointHelperProps {
  warnings: number;
  errors: number;
  valid: boolean;
}
const itemIngestEndpointHelper = async (
  props: ItemIngestEndpointHelperProps
) => {
  const { warnings, errors, valid } = props;

  const response = await fetch('/src/mocks/ItemsTemplate-test.xlsx');
  const blob = await response.blob();

  return new HttpResponse(blob, {
    status: 200,
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="ItemsTemplate-Validated.xlsx"`,
      'IMSIngestAPI-Validation-Warnings': String(warnings),
      'IMSIngestAPI-Validation-Errors': String(errors),
      'IMSIngestAPI-Validation-Valid': String(valid),
    },
  });
};

describe('Systems', () => {
  beforeEach(() => {
    cy.visit('/systems');
  });

  afterEach(() => {
    cy.clearMocks();
  });

  it('should eventually load', () => {
    cy.findByText('Root systems').should('be.visible');
    cy.findByText('Giant laser').should('be.visible');
  });

  it('should eventually load in critical mode  at root', () => {
    cy.setMode({ critical: true });
    cy.findByText('Root systems').should('be.visible');
    cy.findByText('Giant laser').should('be.visible');

    cy.findAllByTestId('ErrorIcon').eq(1).should('exist');
    cy.findAllByTestId('ErrorIcon').eq(1).trigger('mouseover');
    cy.findByText('This system is critical.');
  });

  it('should eventually load in critical mode', () => {
    cy.visit(
      '/systems/656da8ef9cba7a76c6f81a5d?state=N4IgxgYiBcDaoEsAmNwEMAuaA2B7A5gK4CmAkhsQLYB0CAzgPoBm2a%2B%2BxKANCAG44kYoDAE8ADsVR0MAJwQA7fCB79sg6CACaxOiAC%2BegLp6gA'
    );
    cy.setMode({ critical: true });
    cy.findAllByText('Pulse Laser').should('have.length', 2);

    cy.findAllByTestId('ErrorIcon').first().should('exist');
    cy.findAllByTestId('ErrorIcon').first().trigger('mouseover');
    cy.findByText('This system is critical.');

    cy.findByText('Returned 3 out of 56 Items').scrollIntoView();

    cy.findAllByTestId('ErrorIcon').last().should('exist');
    cy.findAllByTestId('ErrorIcon').last().trigger('mouseover');
    cy.findByText('This catalogue item is critical.');
  });

  it('should eventually load displaying system not found when system does not exist', () => {
    cy.visit('/systems/invalid_id');

    cy.findByText(
      `We're sorry, the page you requested was not found on the server. If you entered the URL manually please check your spelling and try again. Otherwise, return to the`,
      { exact: false }
    ).should('exist');

    cy.findByRole('link', { name: 'systems home page' }).should('exist');
  });

  it('should be able to navigate through subsystems', () => {
    cy.findByRole('button', { name: 'Hide root systems' }).click();

    cy.findByText('No system selected').scrollIntoView();
    cy.findByText('No system selected').should('be.visible');

    cy.findByText('Please select a system').should('be.visible');

    // Navigate deeper

    cy.findByRole('button', { name: 'Show root systems' }).click();
    cy.findByRole('link', { name: 'Giant laser' }).click();
    cy.url().should('include', '/systems/65328f34a40ff5301575a4e3');
    cy.findByText('No system selected').should('not.exist');
    cy.findByText('Please select a system').should('not.exist');

    cy.findByRole('link', { name: 'Smaller laser' }).scrollIntoView();
    cy.findByRole('link', { name: 'Smaller laser' }).should('be.visible');
    cy.findByRole('button', { name: 'Hide subsystems' }).click();

    cy.findByText('Juan Horton').should('be.visible');
    cy.findByText('Description').scrollIntoView();
    cy.findByText('Description').should('be.visible');

    // Navigate deeper again
    cy.findByRole('button', { name: 'Show subsystems' }).click();
    cy.findByRole('link', { name: 'Smaller laser' }).scrollIntoView();
    cy.findByRole('link', { name: 'Smaller laser' }).click();
    cy.url().should('include', '/systems/65328f34a40ff5301575a4e4');

    cy.findByRole('link', { name: 'Pulse Laser' }).should('be.visible');

    cy.findByRole('button', { name: 'Hide subsystems' }).click();

    cy.findByText('Daniel Morrison').should('be.visible');
    cy.findByText('Description').scrollIntoView();
    cy.findByText('Description').should('be.visible');
  });

  it('should be able to open the systems table in full screen, close it, and navigate back to the fullscreen mode', () => {
    cy.visit('/systems');

    cy.findByText('Giant laser').should('be.visible');

    // Rows per page (subsystems)
    cy.findAllByRole('button', { name: 'Toggle full screen' }).eq(0).click();

    cy.location('search').should(
      'eq',
      '?subState=N4IgZgyiBcAuBOBXApgGhAYwGoEsDOMoAtgPYAmOYOyZA%2BrDkcjAiuqRVTbQEYCeLJGkzxkAQ1jcGTQWxCMADiXiwxAOwzM4Q9GWR4M8HAoYk1s4SQDua5PAvoANiQwScZh-Ly0wjsQHN-GhgwMUc8ZABfSKA'
    );
    cy.findByText('Storage system for various items.').scrollIntoView();
    cy.findByText('Storage system for various items.').should('be.visible');

    cy.findAllByRole('button', { name: 'Toggle full screen' }).eq(0).click();

    cy.findByText('Storage system for various items.').should('not.exist');
    cy.location('search').should('eq', '');

    // Ensure the same state is recovered
    cy.go('back');

    cy.location('search').should(
      'eq',
      '?subState=N4IgZgyiBcAuBOBXApgGhAYwGoEsDOMoAtgPYAmOYOyZA%2BrDkcjAiuqRVTbQEYCeLJGkzxkAQ1jcGTQWxCMADiXiwxAOwzM4Q9GWR4M8HAoYk1s4SQDua5PAvoANiQwScZh-Ly0wjsQHN-GhgwMUc8ZABfSKA'
    );
    cy.findByText('Storage system for various items.').scrollIntoView();
    cy.findByText('Storage system for various items.').should('be.visible');
  });

  it('should be able to use browser back to undo a pagination state change', () => {
    // Full HD standard desktop resolution
    cy.viewport(1920, 1080);
    cy.visit('/systems/65328f34a40ff5301575a4e3');

    cy.findByText('Smaller laser').should('be.visible');

    // Rows per page (subsystems)
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(0)
      .scrollIntoView();
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(0)
      .within(() => {
        cy.findByText('30').should('be.visible');
      });
    cy.findAllByRole('combobox', { name: 'Rows per page' }).eq(0).click();
    cy.findByRole('listbox').within(() => {
      cy.findByText(45).click();
    });
    cy.location('search').should(
      'eq',
      '?subState=N4IgDiBcpghg5gUwMoEsBeioBYCsAacBRASQDsATRADygAYBfBoA'
    );

    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(0)
      .scrollIntoView();
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(0)
      .within(() => {
        cy.findByText('30').should('not.exist');
        cy.findByText('45').should('be.visible');
      });

    // Rows per page (items)
    // To be addressed in #1492
    // eslint-disable-next-line cypress/no-unnecessary-waiting
    cy.wait(5000);
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .scrollIntoView();
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .within(() => {
        cy.findByText('30').should('be.visible');
      });
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .click({ force: true });
    cy.findByRole('listbox').within(() => {
      cy.findByText(45).click();
    });
    cy.location('search', { timeout: 10000 }).should(
      'eq',
      '?subState=N4IgDiBcpghg5gUwMoEsBeioBYCsAacBRASQDsATRADygAYBfBoA&state=N4IgDiBcpghg5gUwMoEsBeioBYCsAacBRASQDsATRADygAYBfBoA'
    );
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .within(() => {
        cy.findByText('30').should('not.exist');
        cy.findByText('45').should('be.visible');
      });

    //Ensure same state is recovered
    cy.go('back');
    cy.findByText('Smaller laser').scrollIntoView();
    cy.findByText('Smaller laser').should('be.visible');
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(0)
      .within(() => {
        cy.findByText('30').should('not.exist');
        cy.findByText('45').should('be.visible');
      });
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .scrollIntoView();
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .within(() => {
        cy.findByText('45').should('not.exist');
        cy.findByText('30').should('be.visible');
      });
    cy.location('search').should(
      'eq',
      '?subState=N4IgDiBcpghg5gUwMoEsBeioBYCsAacBRASQDsATRADygAYBfBoA'
    );

    cy.go('back');
    cy.findByText('Smaller laser').scrollIntoView();
    cy.findByText('Smaller laser').should('be.visible');
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(0)
      .within(() => {
        cy.findByText('45').should('not.exist');
        cy.findByText('30').should('be.visible');
      });
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .scrollIntoView();
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .within(() => {
        cy.findByText('45').should('not.exist');
        cy.findByText('30').should('be.visible');
      });
    cy.location('search').should('eq', '');
  });

  it('should be able to navigate through subsystems while preserving the table states when going back', () => {
    // Full HD standard desktop resolution
    cy.viewport(1920, 1080);
    cy.visit('/systems/65328f34a40ff5301575a4e3');

    cy.findAllByRole('progressbar', { timeout: 10000 }).should('not.exist');

    cy.findByText('Smaller laser').should('be.visible');

    // Rows per page (subsystems)
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(0)
      .scrollIntoView();
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(0)
      .within(() => {
        cy.findByText('30').should('be.visible');
      });
    cy.findAllByRole('combobox', { name: 'Rows per page' }).eq(0).click();
    cy.findByRole('listbox').within(() => {
      cy.findByText(45).click();
    });
    cy.location('search').should(
      'eq',
      '?subState=N4IgDiBcpghg5gUwMoEsBeioBYCsAacBRASQDsATRADygAYBfBoA'
    );
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(0)
      .within(() => {
        cy.findByText('30').should('not.exist');
        cy.findByText('45').should('be.visible');
      });

    // Rows per page (items)
    // To be addressed in #1492
    // eslint-disable-next-line cypress/no-unnecessary-waiting
    cy.wait(5000);
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .scrollIntoView();

    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .within(() => {
        cy.findByText('30').should('be.visible');
      });
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .click({ force: true });
    cy.findByRole('listbox').within(() => {
      cy.findByText(45).click();
    });
    cy.location('search').should(
      'eq',
      '?subState=N4IgDiBcpghg5gUwMoEsBeioBYCsAacBRASQDsATRADygAYBfBoA&state=N4IgDiBcpghg5gUwMoEsBeioBYCsAacBRASQDsATRADygAYBfBoA'
    );
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .within(() => {
        cy.findByText('30').should('not.exist');
        cy.findByText('45').should('be.visible');
      });

    // Navigate deeper
    cy.findByText('Smaller laser').click({ force: true });
    cy.findAllByRole('progressbar', { timeout: 10000 }).should('not.exist');
    cy.url().should('include', '/systems/65328f34a40ff5301575a4e4');
    cy.location('search').should('eq', '');
    cy.findByText('Pulse Laser').scrollIntoView();
    cy.findByText('Pulse Laser').should('be.visible');
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(0)
      .within(() => cy.findByText('30').should('be.visible'));
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .scrollIntoView();
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .within(() => cy.findByText('30').should('be.visible'));
    cy.location('search').should('eq', '');

    //Ensure same state is recovered
    cy.go('back');
    cy.findAllByRole('progressbar', { timeout: 10000 }).should('not.exist');
    cy.findByText('Smaller laser').scrollIntoView();
    cy.findByText('Smaller laser').should('be.visible');
    cy.findByText('Pulse Laser').should('not.exist');

    // Rows per page
    cy.location('search').should(
      'eq',
      '?subState=N4IgDiBcpghg5gUwMoEsBeioBYCsAacBRASQDsATRADygAYBfBoA&state=N4IgDiBcpghg5gUwMoEsBeioBYCsAacBRASQDsATRADygAYBfBoA'
    );
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(0)
      .within(() => {
        cy.findByText('30').should('not.exist');
        cy.findByText('45').should('be.visible');
      });
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .scrollIntoView();
    cy.findAllByRole('combobox', { name: 'Rows per page' })
      .eq(1)
      .within(() => {
        cy.findByText('30').should('not.exist');
        cy.findByText('45').should('be.visible');
      });
  });

  it('should be able to navigate to an items catalogue item landing page', () => {
    cy.findByRole('link', { name: 'Pulse Laser' }).click();

    cy.findByRole('button', { name: 'Show/Hide filters' }).scrollIntoView();
    cy.findByRole('button', { name: 'Show/Hide filters' }).click();

    cy.findAllByRole('link', { name: 'Cameras 8' }).first().scrollIntoView();
    cy.findAllByRole('link', { name: 'Cameras 8' })
      .first()
      .click({ force: true });

    // Check now on landing page for the catalogue item
    cy.url().should('include', '/catalogue/4/items/27');
    cy.findByText('Properties').scrollIntoView();
    cy.findByText('Properties').should('be.visible');
  });

  it("should be able to navigate to an item's landing page", () => {
    cy.findByRole('link', { name: 'Pulse Laser' }).click();

    cy.findByRole('button', { name: 'Show/Hide filters' }).scrollIntoView();
    cy.findByRole('button', { name: 'Show/Hide filters' }).click();

    // Wait for progress bar to disappear before interacting with filters
    cy.findAllByRole('progressbar', { timeout: 10000 }).should('not.exist');

    cy.findAllByRole('button', { name: 'Expand' }).eq(1).scrollIntoView();
    cy.findAllByRole('button', { name: 'Expand' }).eq(1).click();
    cy.findByRole('link', { name: 'QnfSKahnQuze' }).scrollIntoView();
    cy.findByRole('link', { name: 'QnfSKahnQuze' }).click({ force: true });

    // Check now on landing page for the item
    cy.url().should('include', '/catalogue/4/items/28/items/z1hJvV8Z');
    cy.findByText('Properties').scrollIntoView();
    cy.findByText('Properties').should('be.visible');
  });

  it('should be able to navigate to the items history page', () => {
    cy.findByRole('link', { name: 'Pulse Laser' }).click();

    // Wait for progress bar to disappear
    cy.findAllByRole('progressbar', { timeout: 10000 }).should('not.exist');

    cy.findByRole('link', { name: "View Pulse Laser's items history" })
      .should('have.attr', 'href')
      .should('include', '/items-history');

    cy.findByRole('link', { name: "View Pulse Laser's items history" }).click();

    cy.findByText('Items history').should('be.visible');
  });

  it("should be able to navigate to a filtered item's table using the spares value", () => {
    cy.findByRole('link', { name: 'Pulse Laser' }).click();
    cy.findByRole('button', { name: 'Show/Hide filters' }).scrollIntoView();
    cy.findByRole('button', { name: 'Show/Hide filters' }).click();

    // Wait for progress bar to disappear before interacting with filters
    cy.findAllByRole('progressbar', { timeout: 10000 }).should('not.exist');

    cy.findAllByRole('button', { name: 'Expand' }).eq(1).scrollIntoView();
    cy.findAllByRole('button', { name: 'Expand' }).eq(1).click();
    cy.findAllByRole('link', { name: '0' }).eq(2).scrollIntoView();
    cy.findAllByRole('link', { name: '0' }).eq(2).click({ force: true });

    // Check now on table view for the item
    cy.url().should(
      'include',
      '/catalogue/4/items/28/items?state=N4IgxgYiBcDaoEsAmMQGcCeaAuBTAtgHTYYAOuhAbgIYA2ArriADQg0NNygnmo4BOCAHYBzFmzqNUAZWwB7ftRFMAvgF11KoA'
    );
    cy.findByRole('button', { name: 'Show Spare Items' }).should('be.disabled');
  });

  it('breadcrumbs should work correctly', () => {
    cy.visit('/systems/65328f34a40ff5301575a4e9');

    cy.findByRole('link', { name: 'Pulse Laser' }).should('be.visible');
    cy.findByRole('link', { name: 'Laser Tech' }).should('be.visible');
    cy.findByRole('link', { name: 'Laser Star' }).should('be.visible');
    cy.findByRole('link', { name: 'Laser Xpress' }).should('be.visible');

    // One in title, one in breadcrumbs
    cy.findAllByText('Plasma Beam').should('have.length', 2);

    // Check can navigate back with breadcrumbs
    cy.findByRole('link', { name: 'Laser Tech' }).click();
    cy.url().should('include', '/systems/65328f34a40ff5301575a4e6');
    cy.findAllByText('Laser Tech').should('have.length', 2);

    // Check can go back to root
    cy.findByRole('button', { name: 'Hide subsystems' }).click();
    cy.findByRole('button', { name: 'navigate to systems home' }).click();
    cy.url().then((url) => {
      expect(url.endsWith('/systems'));
    });

    cy.findByRole('button', { name: 'Hide root systems' }).click();
    cy.findByText('No system selected').scrollIntoView();
    cy.findByText('No system selected').should('be.visible');
    cy.findByText('Please select a system').should('be.visible');
  });

  describe('Add', () => {
    it('adds a root system with only required parameters', () => {
      cy.findByRole('button', { name: 'Add System' }).click();
      cy.findByLabelText('Name *').type('System name');

      cy.findByLabelText('Type *').click();
      cy.findByRole('option', { name: 'Operational' }).click();

      cy.startSnoopingBrowserMockedRequest();

      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();

      cy.findByRole('dialog').should('not.exist');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/v1/systems',
      }).should(async (postRequests) => {
        expect(postRequests.length).equal(1);
        expect(JSON.stringify(await postRequests[0].json())).equal(
          JSON.stringify({
            name: 'System name',
            importance: 'medium',
            type_id: '2',
            modified_comment: 'A test comment',
          })
        );
      });
    });

    it('adds a root system with all parameters', () => {
      cy.findByRole('button', { name: 'Add System' }).click();

      cy.findByLabelText('Name *').type('System name');
      cy.findByLabelText('Type *').click();
      cy.findByRole('option', { name: 'Operational' }).click();
      cy.findByLabelText('Description').type('System description');
      cy.findByLabelText('Location').type('System location');
      cy.findByLabelText('Owner').type('System owner');
      cy.findByLabelText('Importance').click();
      cy.findByRole('option', { name: 'high' }).click();

      cy.startSnoopingBrowserMockedRequest();

      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();
      cy.findByRole('dialog').should('not.exist');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/v1/systems',
      }).should(async (postRequests) => {
        expect(postRequests.length).equal(1);
        expect(JSON.stringify(await postRequests[0].json())).equal(
          JSON.stringify({
            name: 'System name',
            description: 'System description',
            location: 'System location',
            owner: 'System owner',
            importance: 'high',
            type_id: '2',
            modified_comment: 'A test comment',
          })
        );
      });
    });

    it('adds a subsystem', () => {
      cy.visit('/systems/65328f34a40ff5301575a4e3');

      cy.findByRole('button', { name: 'Add Subsystem' }).click();
      cy.findByLabelText('Name *').type('System name');

      cy.startSnoopingBrowserMockedRequest();

      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();
      cy.findByRole('dialog').should('not.exist');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/v1/systems',
      }).should(async (postRequests) => {
        expect(postRequests.length).equal(1);
        expect(JSON.stringify(await postRequests[0].json())).equal(
          JSON.stringify({
            name: 'System name',
            importance: 'medium',
            type_id: '2',
            modified_comment: 'A test comment',
            parent_id: '65328f34a40ff5301575a4e3',
          })
        );
      });
    });

    it('displays error message when name is not given that disappears once closed', () => {
      cy.visit('/systems');

      cy.findByRole('button', { name: 'Add System' }).click();
      cy.findByRole('button', { name: 'Continue' }).click();
      cy.findByText('Please enter a name.').should('be.visible');
      cy.findByRole('button', { name: 'Continue' }).should('be.disabled');
      cy.findByRole('button', { name: 'Cancel' }).click();
      cy.findByRole('button', { name: 'Add System' }).click();
      cy.findByText('Please enter a name.').should('not.exist');
    });

    it('displays error message if the system has a duplicate name that disappears once closed', () => {
      cy.visit('/systems');

      cy.findByRole('button', { name: 'Add System' }).click();
      cy.findByLabelText('Name *').type('Error 409');

      cy.findByLabelText('Type *').click();
      cy.findByRole('option', { name: 'Operational' }).click();
      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();

      cy.findByText(
        'A system with the same name already exists within the parent system. Please enter a different name.'
      ).should('be.visible');
      cy.findByRole('button', { name: 'Continue' }).should('be.disabled');
      cy.findByRole('button', { name: 'Cancel' }).click();
      cy.findByRole('button', { name: 'Add System' }).click();
      cy.findByText(
        'A system with the same name already exists within the parent system. Please enter a different name.'
      ).should('not.exist');
    });

    it('displays error message if the system type id is not found', () => {
      cy.visit('/systems');

      cy.findByRole('button', { name: 'Add System' }).click();
      cy.findByLabelText('Name *').type('Error type not found');

      cy.findByLabelText('Type *').click();
      cy.findByRole('option', { name: 'Operational' }).click();
      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();

      cy.findByText(
        'The specified system type does not exist. Please select a valid system type.'
      ).should('be.visible');
      cy.findByRole('button', { name: 'Continue' }).should('be.disabled');
      cy.findByRole('button', { name: 'Cancel' }).click();
      cy.findByRole('button', { name: 'Add System' }).click();
      cy.findByText(
        'The specified system type does not exist. Please select a valid system type.'
      ).should('not.exist');
    });
  });

  describe('Edit', () => {
    it("edits all of a system's fields", () => {
      cy.visit('/systems');

      cy.findAllByLabelText('Row Actions').eq(2).click();
      cy.findByText('Edit').click();

      cy.findByLabelText('Name *').clear();
      cy.findByLabelText('Name *').type('System name');
      cy.findByLabelText('Description').clear();
      cy.findByLabelText('Description').type('System description');
      cy.findByLabelText('Location').clear();
      cy.findByLabelText('Location').type('System location');
      cy.findByLabelText('Owner').clear();
      cy.findByLabelText('Owner').type('System owner');
      cy.findByLabelText('Importance').click();
      cy.findByRole('option', { name: 'medium' }).click();

      cy.startSnoopingBrowserMockedRequest();

      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();

      cy.findByRole('dialog').should('not.exist');

      cy.findBrowserMockedRequests({
        method: 'PATCH',
        url: '/v1/systems/656da8ef9cba7a76c6f81a5d',
      }).should(async (patchRequests) => {
        expect(patchRequests.length).equal(1);
        expect(JSON.stringify(await patchRequests[0].json())).equal(
          JSON.stringify({
            name: 'System name',
            description: 'System description',
            location: 'System location',
            owner: 'System owner',
            importance: 'medium',
            modified_comment: 'A test comment',
          })
        );
      });
    });

    it("edits only a system's name", () => {
      cy.visit('/systems');

      cy.findAllByLabelText('Row Actions').eq(2).click();
      cy.findByText('Edit').click();

      cy.findByLabelText('Name *').clear();
      cy.findByLabelText('Name *').type('System name');

      cy.startSnoopingBrowserMockedRequest();

      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();

      cy.findByRole('dialog').should('not.exist');

      cy.findBrowserMockedRequests({
        method: 'PATCH',
        url: '/v1/systems/656da8ef9cba7a76c6f81a5d',
      }).should(async (patchRequests) => {
        expect(patchRequests.length).equal(1);
        expect(JSON.stringify(await patchRequests[0].json())).equal(
          JSON.stringify({
            name: 'System name',
            modified_comment: 'A test comment',
          })
        );
      });
    });

    it('displays error message when no field has been edited that disappears when description is edited', () => {
      cy.visit('/systems');

      cy.findAllByLabelText('Row Actions').eq(1).click();
      cy.findByText('Edit').click();

      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();

      cy.findByText(
        "There have been no changes made. Please change a field's value or press Cancel to exit."
      ).should('be.visible');
      cy.findByRole('button', { name: 'Continue' }).should('be.disabled');
      cy.findByLabelText('Description').type('1');
      cy.findByText(
        "There have been no changes made. Please change a field's value or press Cancel to exit."
      ).should('not.exist');
    });

    it('displays error message when name is not given that disappears once closed', () => {
      cy.visit('/systems');

      cy.findAllByLabelText('Row Actions').eq(1).click();
      cy.findByText('Edit').click();

      cy.findByLabelText('Name *').clear();
      cy.findByRole('button', { name: 'Continue' }).click();
      cy.findByText('Please enter a name.').should('be.visible');
      cy.findByRole('button', { name: 'Continue' }).should('be.disabled');
      cy.findByRole('button', { name: 'Cancel' }).click();

      cy.findAllByLabelText('Row Actions').eq(1).click();
      cy.findByText('Edit').click();

      cy.findByText('Please enter a name.').should('not.exist');
    });

    it('displays error message if user edits the type when system has child elements', () => {
      cy.visit('/systems');

      cy.findAllByLabelText('Row Actions').eq(1).click();
      cy.findByText('Edit').click();

      cy.findByLabelText('Name *').clear();
      cy.findByLabelText('Name *').type(
        'Error editing type whilst having children'
      );
      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();

      cy.findByText(
        'Cannot change the type of a system that has child systems and items. Please remove all child systems and items before changing the type.'
      ).should('exist');
      cy.findByRole('button', { name: 'Continue' }).should('be.disabled');
      cy.findByRole('button', { name: 'Cancel' }).click();

      cy.findAllByLabelText('Row Actions').eq(1).click();
      cy.findByText('Edit').click();

      cy.findByText(
        'Cannot change the type of a system that has child systems and items. Please remove all child systems and items before changing the type.'
      ).should('not.exist');
    });

    it('displays error message if the system type id is not found', () => {
      cy.visit('/systems');

      cy.findAllByLabelText('Row Actions').eq(1).click();
      cy.findByText('Edit').click();

      cy.findByLabelText('Name *').clear();
      cy.findByLabelText('Name *').type('Error type not found');
      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();

      cy.findByText(
        'The specified system type does not exist. Please select a valid system type.'
      ).should('exist');
      cy.findByRole('button', { name: 'Continue' }).should('be.disabled');
      cy.findByRole('button', { name: 'Cancel' }).click();

      cy.findAllByLabelText('Row Actions').eq(1).click();
      cy.findByText('Edit').click();

      cy.findByText(
        'The specified system type does not exist. Please select a valid system type.'
      ).should('not.exist');
    });
    it('displays error message if the system has a duplicate name that disappears once closed', () => {
      cy.visit('/systems');

      cy.findAllByLabelText('Row Actions').eq(1).click();
      cy.findByText('Edit').click();

      cy.findByLabelText('Name *').clear();
      cy.findByLabelText('Name *').type('Error 409');
      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();

      cy.findByText(
        'A system with the same name already exists within the parent system. Please enter a different name.'
      ).should('be.visible');
      cy.findByRole('button', { name: 'Continue' }).should('be.disabled');
      cy.findByRole('button', { name: 'Cancel' }).click();

      cy.findAllByLabelText('Row Actions').eq(1).click();
      cy.findByText('Edit').click();

      cy.findByText(
        'A system with the same name already exists within the parent system. Please enter a different name.'
      ).should('not.exist');
    });
  });

  describe('Duplicate', () => {
    // Error checking is omitted here as same logic as in add

    it('duplicates a system editing all fields (in root)', () => {
      cy.visit('/systems');

      cy.findAllByLabelText('Row Actions').eq(2).click();
      cy.findByText('Duplicate').click();

      // Should default to having _copy_1 in the name
      cy.findByLabelText('Name *').should('have.value', 'Pulse Laser_copy_1');

      cy.findByLabelText('Name *').clear();
      cy.findByLabelText('Name *').type('System name');
      cy.findByLabelText('Description').clear();
      cy.findByLabelText('Description').type('System description');
      cy.findByLabelText('Location').clear();
      cy.findByLabelText('Location').type('System location');
      cy.findByLabelText('Owner').clear();
      cy.findByLabelText('Owner').type('System owner');
      cy.findByLabelText('Importance').click();
      cy.findByRole('option', { name: 'medium' }).click();

      cy.startSnoopingBrowserMockedRequest();

      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();

      cy.findByRole('dialog').should('not.exist');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/v1/systems',
      }).should(async (postRequests) => {
        expect(postRequests.length).equal(1);
        expect(JSON.stringify(await postRequests[0].json())).equal(
          JSON.stringify({
            name: 'System name',
            description: 'System description',
            location: 'System location',
            owner: 'System owner',
            importance: 'medium',
            type_id: '2',
            modified_comment: 'A test comment',
          })
        );
      });
    });

    it("duplicates a system editing only a system's name (in subsystem)", () => {
      cy.visit('/systems/65328f34a40ff5301575a4e3');

      cy.findAllByLabelText('Row Actions').eq(0).click();
      cy.findByText('Duplicate').click();

      // Should default to having _copy_1 in the name
      cy.findByLabelText('Name *').should('have.value', 'Smaller laser_copy_1');

      cy.findByLabelText('Name *').clear();
      cy.findByLabelText('Name *').type('System name');

      cy.startSnoopingBrowserMockedRequest();

      cy.findByRole('button', { name: 'Continue' }).click();

      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();
      cy.findByRole('dialog').should('not.exist');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/v1/systems',
      }).should(async (postRequests) => {
        expect(postRequests.length).equal(1);
        expect(JSON.stringify(await postRequests[0].json())).equal(
          JSON.stringify({
            name: 'System name',
            description:
              'Pretty speech spend mouth control skill. Fire together return message catch food wish.',
            location: '848 James Lock Suite 863\nNew Robertbury, PW 17883',
            owner: 'Daniel Morrison',
            importance: 'low',
            type_id: '2',
            modified_comment: 'A test comment',
            parent_id: '65328f34a40ff5301575a4e3',
          })
        );
      });
    });
  });

  it('edits a system from a landing page', () => {
    // Catch error to avoid the CI failing unnecessarily
    Cypress.on('uncaught:exception', (err) => {
      if (err.message.includes('ResizeObserver')) {
        return false;
      }
    });
    cy.visit('/systems/65328f34a40ff5301575a4e3');

    cy.findByRole('button', { name: 'Hide subsystems' }).click();

    cy.findByRole('button', { name: 'systems page actions menu' }).click();
    cy.findByRole('menuitem', { name: 'Edit' }).should('exist');
    cy.findByRole('menuitem', { name: 'Edit' }).click();

    cy.findByRole('dialog', { name: 'Edit System' }).should('exist');

    cy.findByLabelText('Name *').clear();
    cy.findByLabelText('Name *').type('System name');

    cy.startSnoopingBrowserMockedRequest();

    cy.findByRole('button', { name: 'Continue' }).click();

    cy.findByLabelText('Comment *').clear();
    cy.findByLabelText('Comment *').type('A test comment');
    cy.findByRole('button', { name: 'Submit' }).click();
    cy.findByRole('dialog').should('not.exist');

    cy.findBrowserMockedRequests({
      method: 'PATCH',
      url: '/v1/systems/65328f34a40ff5301575a4e3',
    }).should(async (patchRequests) => {
      expect(patchRequests.length).equal(1);
      expect(JSON.stringify(await patchRequests[0].json())).equal(
        JSON.stringify({
          name: 'System name',
          modified_comment: 'A test comment',
        })
      );
    });
  });

  it('navigate to system history from a landing page', () => {
    // Catch error to avoid the CI failing unnecessarily
    Cypress.on('uncaught:exception', (err) => {
      if (err.message.includes('ResizeObserver')) {
        return false;
      }
    });
    cy.visit('/systems/65328f34a40ff5301575a4e3');

    cy.findByRole('button', { name: 'Hide subsystems' }).click();

    cy.findByRole('button', { name: 'systems page actions menu' }).click();
    cy.findByRole('menuitem', { name: 'View History' }).should('exist');
    cy.findByRole('menuitem', { name: 'View History' }).click();

    cy.url().should('include', '/systems/65328f34a40ff5301575a4e3/history');

    cy.findByText('Change system description').should('be.visible');
  });

  it('deletes a system', () => {
    cy.visit('/systems');

    cy.findAllByLabelText('Row Actions').eq(2).click();
    cy.findByText('Delete').click();

    cy.startSnoopingBrowserMockedRequest();
    cy.findByRole('button', { name: 'Continue' }).click();

    cy.findBrowserMockedRequests({
      method: 'DELETE',
      url: '/v1/systems/656da8ef9cba7a76c6f81a5d',
    }).should((deleteRequests) => {
      expect(deleteRequests.length).equal(1);
    });
  });

  it('displays an error when attempting to delete a system with children that hides once closed', () => {
    cy.visit('/systems');

    cy.findAllByLabelText('Row Actions').eq(1).click();
    cy.findByText('Delete').click();

    cy.startSnoopingBrowserMockedRequest();
    cy.findByRole('button', { name: 'Continue' }).click();

    cy.findByRole('dialog')
      .should('exist')
      .within(() => {
        cy.findByText(
          'System has child elements and cannot be deleted, please delete the child systems first'
        ).should('exist');
      });
    cy.findByRole('button', { name: 'Continue' }).should('be.disabled');

    cy.findByRole('button', { name: 'Cancel' }).click();

    cy.findAllByLabelText('Row Actions').eq(1).click();
    cy.findByText('Delete').click();

    cy.findByRole('dialog')
      .should('exist')
      .within(() => {
        cy.findByText(
          'System has child elements and cannot be deleted, please delete the child systems first'
        ).should('not.exist');
      });
  });

  it('opens add dialog from directory and then closes it', () => {
    cy.visit('/systems');
    cy.findAllByRole('checkbox', { name: 'Toggle select row' }).eq(1).click();

    cy.findByRole('button', { name: 'Copy to' }).click();

    cy.findByRole('dialog')
      .should('exist')
      .within(() => {
        cy.findByRole('button', { name: 'Add System' }).click();
      });

    cy.findByLabelText('Name *').should('exist');

    cy.findByRole('button', { name: 'Cancel' }).click();

    //checks directory is the only dialog on screen
    cy.findAllByRole('dialog').should('have.length', 1);
  });

  it('moves systems', () => {
    cy.visit('/systems');
    cy.findAllByRole('checkbox', { name: 'Toggle select row' }).eq(2).click();
    cy.findAllByRole('checkbox', { name: 'Toggle select row' }).eq(3).click();
    cy.findByRole('button', { name: 'Move to' }).click();

    cy.startSnoopingBrowserMockedRequest();

    cy.findByRole('dialog')
      .should('be.visible')
      .within(() => {
        cy.findByLabelText('Giant laser row').click();
        cy.findByRole('button', { name: 'Move here' }).click();
      });

    cy.findByLabelText('Comment *').clear();
    cy.findByLabelText('Comment *').type('A test comment');
    cy.findByRole('button', { name: 'Submit' }).click();

    cy.findByRole('dialog').should('not.exist');

    cy.findBrowserMockedRequests({
      method: 'PATCH',
      url: '/v1/systems/:id',
    }).should(async (patchRequests) => {
      expect(patchRequests.length).eq(2);
      expect(patchRequests[0].url.toString()).to.contain(
        '/656da8ef9cba7a76c6f81a5d'
      );
      expect(JSON.stringify(await patchRequests[0].json())).equal(
        JSON.stringify({
          parent_id: '65328f34a40ff5301575a4e3',
          modified_comment: 'A test comment',
        })
      );
      expect(patchRequests[1].url.toString()).to.contain(
        '/656ef565ed0773f82e44bc6d'
      );
      expect(JSON.stringify(await patchRequests[1].json())).equal(
        JSON.stringify({
          parent_id: '65328f34a40ff5301575a4e3',
          modified_comment: 'A test comment',
        })
      );
    });
  });

  it('copies systems', () => {
    cy.visit('/systems');

    cy.findAllByRole('checkbox', { name: 'Toggle select row' }).eq(2).click();
    cy.findAllByRole('checkbox', { name: 'Toggle select row' }).eq(3).click();

    cy.findByRole('button', { name: 'Copy to' }).click();

    cy.startSnoopingBrowserMockedRequest();

    cy.findByRole('dialog')
      .should('be.exist')
      .within(() => {
        cy.findByLabelText('Giant laser row').click();
        cy.findByRole('button', { name: 'Copy here' }).click();
      });

    cy.findByLabelText('Comment *').clear();
    cy.findByLabelText('Comment *').type('A test comment');
    cy.findByRole('button', { name: 'Submit' }).click();

    cy.findByRole('dialog').should('not.exist');

    cy.findBrowserMockedRequests({
      method: 'POST',
      url: '/v1/systems',
    }).should(async (postRequests) => {
      expect(postRequests.length).eq(2);
      expect(JSON.stringify(await postRequests[0].json())).equal(
        JSON.stringify({
          parent_id: '65328f34a40ff5301575a4e3',
          name: 'Pulse Laser',
          description: 'Ullam fuga neque fugiat dolores laborum.',
          location: "Studio 80s\nO'Sullivan trail\nVictoriaville\nNP1R 4QP",
          owner: 'Antony Yates',
          importance: 'high',
          id: '656da8ef9cba7a76c6f81a5d',
          code: 'pulse-laser',
          created_time: '2024-01-01T12:00:00.000+00:00',
          modified_time: '2024-01-02T13:10:10.000+00:00',
          modified_comment: 'A test comment',
          modified_by: 'Alex Chen',
          type_id: '2',
          is_flagged: true,
          type: {
            id: '2',
            value: 'Operational',
            description: 'Operational system type',
          },
        })
      );
      expect(JSON.stringify(await postRequests[1].json())).equal(
        JSON.stringify({
          parent_id: '65328f34a40ff5301575a4e3',
          name: 'Pico Laser',
          description: 'Totam maxime est.',
          location: 'Flat 90w\nWatson inlet\nNew Eric\nG05 6SZ',
          owner: 'Dr Stacey Ward',
          importance: 'low',
          id: '656ef565ed0773f82e44bc6d',
          code: 'pico-laser',
          created_time: '2024-01-01T12:00:00.000+00:00',
          modified_time: '2024-01-02T13:10:10.000+00:00',
          type_id: '2',
          modified_comment: 'A test comment',
          modified_by: 'Sarah Jenkins',
          is_flagged: false,
          type: {
            id: '2',
            value: 'Operational',
            description: 'Operational system type',
          },
        })
      );
    });
  });
  describe('Move', () => {
    it('moves items', () => {
      cy.findByRole('link', { name: 'Pulse Laser' }).click();
      cy.findByText('Antony Yates').should('exist');

      cy.findByRole('button', { name: 'Show/Hide filters' }).scrollIntoView();
      cy.findByRole('button', { name: 'Show/Hide filters' }).click();

      // Wait for progress bar to disappear before interacting with filters
      cy.findAllByRole('progressbar').should('not.exist');

      cy.findAllByRole('button', { name: 'Expand' }).eq(1).scrollIntoView();
      cy.findAllByRole('button', { name: 'Expand' }).eq(1).click();

      // Second table, first checkbox
      cy.findByRole('table')

        .within(() => {
          cy.findAllByRole('checkbox', {
            name: 'Toggle select row',
          })
            .eq(1)
            .click({ force: true });

          cy.findAllByRole('checkbox', {
            name: 'Toggle select row',
          })
            .eq(2)
            .click({ force: true });
        });

      cy.findByRole('button', { name: 'Move to' }).click();

      cy.startSnoopingBrowserMockedRequest();

      cy.findByRole('dialog')
        .should('be.visible')
        .within(() => {
          cy.findByRole('button', { name: 'navigate to systems home' }).click();
          cy.findByLabelText('Storage row').click();

          cy.findByText('Item Moving Rule Applied').should('exist');
          cy.findByRole('button', { name: 'Move here' }).click();
        });
      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();
      cy.findByRole('dialog').should('not.exist');

      cy.findBrowserMockedRequests({
        method: 'PATCH',
        url: '/v1/items/:id',
      }).should(async (patchRequests) => {
        expect(patchRequests.length).eq(2);
        expect(patchRequests[0].url.toString()).to.contain('/hoicQciP');
        expect(JSON.stringify(await patchRequests[0].json())).equal(
          JSON.stringify({
            modified_comment: 'A test comment',
            system_id: '657f8c3b2a1b4e5d8f9b3c4e5',
            usage_status_id: '2',
          })
        );
        expect(patchRequests[1].url.toString()).to.contain('/loiykp5U');
        expect(JSON.stringify(await patchRequests[1].json())).equal(
          JSON.stringify({
            modified_comment: 'A test comment',
            system_id: '657f8c3b2a1b4e5d8f9b3c4e5',
            usage_status_id: '2',
          })
        );
      });
    });

    it('moves items (admin mode)', () => {
      cy.visit('/systems');
      cy.setMode({ admin: true });

      cy.findByRole('link', { name: 'Pulse Laser' }).click();
      cy.findByText('Antony Yates').should('exist');
      cy.findByRole('button', { name: 'Show/Hide filters' }).scrollIntoView();
      cy.findByRole('button', { name: 'Show/Hide filters' }).click();

      // Wait for progress bar to disappear before interacting with filters
      cy.findAllByRole('progressbar').should('not.exist');

      cy.findAllByRole('button', { name: 'Expand' }).eq(1).scrollIntoView();
      cy.findAllByRole('button', { name: 'Expand' }).eq(1).click();

      // Second table, first checkbox
      cy.findByRole('table').within(() => {
        cy.findAllByRole('checkbox', {
          name: 'Toggle select row',
        })
          .eq(1)
          .click({ force: true });

        cy.findAllByRole('checkbox', {
          name: 'Toggle select row',
        })
          .eq(2)
          .click({ force: true });
      });

      cy.findByRole('button', { name: 'Move to as Admin' }).click();

      cy.startSnoopingBrowserMockedRequest();

      cy.findByRole('dialog')
        .should('be.visible')
        .within(() => {
          cy.findByRole('button', { name: 'navigate to systems home' }).click();
          cy.findByLabelText('Giant laser row').click();
          cy.findByRole('button', { name: 'Next' }).click();
        });

      cy.findAllByRole('combobox').eq(1).click({
        scrollBehavior: 'center',
      });
      cy.findByRole('option', { name: 'Scrapped' }).click();

      cy.findByRole('button', { name: 'Continue' }).click();
      cy.findByLabelText('Comment *').clear();
      cy.findByLabelText('Comment *').type('A test comment');
      cy.findByRole('button', { name: 'Submit' }).click();
      cy.findByRole('dialog').should('not.exist');

      cy.findBrowserMockedRequests({
        method: 'PATCH',
        url: '/v1/items/:id',
      }).should(async (patchRequests) => {
        expect(patchRequests.length).eq(2);
        expect(patchRequests[0].url.toString()).to.contain('/hoicQciP');
        expect(JSON.stringify(await patchRequests[0].json())).equal(
          JSON.stringify({
            modified_comment: 'A test comment',
            system_id: '65328f34a40ff5301575a4e3',
            usage_status_id: '3',
          })
        );
        expect(patchRequests[1].url.toString()).to.contain('/loiykp5U');
        expect(JSON.stringify(await patchRequests[1].json())).equal(
          JSON.stringify({
            modified_comment: 'A test comment',
            system_id: '65328f34a40ff5301575a4e3',
            usage_status_id: '1',
          })
        );
      });
    });

    it('display errors message and clears error message when resolved', () => {
      cy.findByRole('link', { name: 'Pulse Laser' }).click();
      cy.findByRole('button', { name: 'Show/Hide filters' })

        .scrollIntoView();
      cy.findByRole('button', { name: 'Show/Hide filters' }).click();

      // Wait for progress bar to disappear before interacting with filters
      cy.findAllByRole('progressbar').should('not.exist');

      cy.findAllByRole('button', { name: 'Expand' }).eq(1).scrollIntoView();
      cy.findAllByRole('button', { name: 'Expand' }).eq(1).click();

      // Second table, first checkbox
      cy.findByRole('table')

        .within(() => {
          cy.findAllByRole('checkbox', {
            name: 'Toggle select row',
          })
            .eq(1)
            .click({ force: true });
          cy.findAllByRole('checkbox', {
            name: 'Toggle select row',
          })
            .eq(2)
            .click({ force: true });
        });

      cy.findByRole('button', { name: 'Move to' }).click();
      const errorMessage =
        'Please move items from current location or root to another system.';
      cy.findByRole('button', { name: 'navigate to systems home' }).click();
      cy.findByText(errorMessage).should('not.exist');
      cy.findByRole('button', { name: 'Move here' }).click();
      cy.findByText(errorMessage).should('exist');

      cy.findAllByText('Storage').first().click();
      cy.findByRole('button', { name: 'Move here' }).should('not.be.disabled');
      cy.findByText(errorMessage).should('not.exist');
    });
  });

  it('edits an item', () => {
    cy.visit('/systems/657f8c3b2a1b4e5d8f9b3c4e5');

    cy.findByRole('button', { name: 'Expand' }).click();
    cy.findByLabelText('Row Actions').first().click();
    cy.findByText('Edit').click();

    cy.findByText('Item Moving Rule Applied').should('exist');

    cy.findByRole('button', { name: 'Next' }).click();

    // Only edit serial number here, same tests are effectively repeated inside the items table (as the same dialogue is used)
    cy.findByLabelText('Serial number').type('test1234');

    cy.findByRole('button', { name: 'Next' }).click();

    cy.startSnoopingBrowserMockedRequest();

    cy.findByRole('button', { name: 'Continue' }).click();
    cy.findByLabelText('Comment *').clear();
    cy.findByLabelText('Comment *').type('A test comment');
    cy.findByRole('button', { name: 'Submit' }).click();
    cy.findByRole('dialog').should('not.exist');

    cy.findBrowserMockedRequests({
      method: 'PATCH',
      url: '/v1/items/:id',
    }).should(async (patchRequests) => {
      expect(patchRequests.length).eq(1);
      expect(JSON.stringify(await patchRequests[0].json())).equal(
        JSON.stringify({
          modified_comment: 'A test comment',
          serial_number: 'dfzqkOJbqifOtest1234',
        })
      );
    });
  });

  it('duplicates an item', () => {
    cy.visit('/systems/657f8c3b2a1b4e5d8f9b3c4e5');

    cy.findByRole('button', { name: 'Expand' }).click();
    cy.findByLabelText('Row Actions').first().click();
    cy.findByText('Duplicate').click();

    cy.findByText('Item Creation Rule Applied').should('exist');

    cy.findByRole('button', { name: 'Next' }).click();
    cy.findByRole('button', { name: 'Next' }).click();

    cy.startSnoopingBrowserMockedRequest();

    cy.findByRole('button', { name: 'Continue' }).click();
    cy.findByLabelText('Comment *').clear();
    cy.findByLabelText('Comment *').type('A test comment');
    cy.findByRole('button', { name: 'Submit' }).click();
    cy.findByRole('dialog').should('not.exist');

    cy.findBrowserMockedRequests({
      method: 'POST',
      url: '/v1/items',
    }).should(async (postRequests) => {
      expect(postRequests.length).eq(1);
      expect(JSON.stringify(await postRequests[0].json())).equal(
        JSON.stringify({
          purchase_order_number: 'wteR6vsp',
          is_defective: true,
          usage_status_id: '0',
          warranty_end_date: '2023-04-01T23:00:00.000Z',
          asset_number: 'DEAbxBGr2M',
          serial_number: 'dfzqkOJbqifO',
          delivered_date: '2023-06-15T23:00:00.000Z',
          notes:
            'uaw8BqYE3vMI5CmOJgFP\n\nThis is a copy of the item with this Serial Number: dfzqkOJbqifO',
          modified_comment: 'A test comment',
          properties: [
            {
              id: '13',
              value: 100,
            },
            {
              id: '14',
              value: 10,
            },
          ],
          catalogue_item_id: '11',
          system_id: '657f8c3b2a1b4e5d8f9b3c4e5',
        })
      );
    });
  });

  it('deletes an item', () => {
    cy.visit('/systems/657f8c3b2a1b4e5d8f9b3c4e8');

    cy.findByRole('button', { name: 'Expand' }).click();
    cy.findByLabelText('Row Actions').first().click();
    cy.findByText('Delete').click();

    cy.findByText('Serial Number: WrgqAVk3qUQK').should('exist');

    cy.startSnoopingBrowserMockedRequest();

    cy.findByRole('button', { name: 'Continue' }).click();

    cy.findBrowserMockedRequests({
      method: 'DELETE',
      url: '/v1/items/:id',
    }).should((deleteRequests) => {
      expect(deleteRequests.length).equal(1);
      const request = deleteRequests[0];
      expect(request.url.toString()).to.contain('qWAdynAI');
    });
  });

  it('downloads items template', () => {
    cy.visit('/systems/656da8ef9cba7a76c6f81a5d');
    cy.setMode({ admin: false });

    cy.findByRole('button', { name: 'Import spreadsheet' }).click();

    cy.findByRole('dialog').should('be.visible');
    cy.findByRole('button', { name: 'Download Template' }).click();
    cy.readFile('./cypress/downloads/ItemsTemplate.xlsx').should('exist');
  });

  describe('item spreadsheets (admin mode)', () => {
    beforeEach(() => {
      cy.visit('/systems/656da8ef9cba7a76c6f81a5d');
      cy.setMode({ admin: true });
      // Catch error to avoid the CI failing unnecessarily
      Cypress.on('uncaught:exception', (err) => {
        if (err.message.includes('ResizeObserver')) {
          return false;
        }
      });
    });

    it('uploads a template', () => {
      cy.findByRole('button', { name: 'Import spreadsheet' }).click();

      cy.findByText('Download Items Template').should('exist');

      cy.findByText('Next').click();

      cy.findByRole('dialog').should('be.visible');

      cy.get('.uppy-Dashboard-input').as('fileInput');

      cy.get('@fileInput')
        .eq(4)
        .selectFile(['cypress/fixtures/spreadsheets/ItemsTemplate.xlsx'], {
          force: true,
        });
      cy.startSnoopingBrowserMockedRequest();

      cy.findByText('Validate 1 file').click();

      cy.findByText('Complete').should('be.visible');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/spreadsheets/items/validate',
      }).should((postRequests) => {
        expect(postRequests.length).eq(1);
      });

      cy.findByText(
        'Validation complete. No errors or warnings found. Please click Next to proceed.'
      ).should('exist');

      cy.findByText('Next').click();

      cy.findByText('Import 1 file').click();

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/spreadsheets/items/ingest',
      }).should((postRequests) => {
        expect(postRequests.length).eq(1);
      });

      cy.findByRole('button', { name: 'Finish' }).click();
      cy.findByText('dialog').should('not.exist');
    });

    it('displays a warning message when there are warnings in the spreadsheet', () => {
      cy.window().its('msw').should('not.equal', undefined);
      cy.window().then((window) => {
        const { worker, http } = window.msw;

        worker.use(
          http.post('/spreadsheets/items/validate', async () => {
            return await itemIngestEndpointHelper({
              warnings: 5,
              errors: 0,
              valid: true,
            });
          })
        );
      });

      cy.findByRole('button', { name: 'Import spreadsheet' }).click();

      cy.findByText('Download Items Template').should('exist');

      cy.findByText('Next').click();

      cy.findByRole('dialog').should('be.visible');

      cy.get('.uppy-Dashboard-input').as('fileInput');

      cy.get('@fileInput')
        .eq(4)
        .selectFile(['cypress/fixtures/spreadsheets/ItemsTemplate.xlsx'], {
          force: true,
        });
      cy.startSnoopingBrowserMockedRequest();

      cy.findByText('Validate 1 file').click();

      cy.findByText('Complete').should('be.visible');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/spreadsheets/items/validate',
      }).should((postRequests) => {
        expect(postRequests.length).eq(1);
      });

      cy.findByText(
        'Validation completed with 5 warnings. A spreadsheet highlighting the warnings has been downloaded. Please click Next to proceed.'
      ).should('exist');

      cy.findByText('Next').click();
      cy.findByText('Import 1 file').click();

      cy.findByText('Complete').should('be.visible');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/spreadsheets/items/ingest',
      }).should((postRequests) => {
        expect(postRequests.length).eq(1);
      });

      cy.readFile('./cypress/downloads/ItemsTemplate-Validated.xlsx').should(
        'exist'
      );
    });

    it('displays an error message when there are errors in the spreadsheet', () => {
      cy.window().its('msw').should('not.equal', undefined);
      cy.window().then((window) => {
        const { worker, http } = window.msw;

        worker.use(
          http.post('/spreadsheets/items/validate', async () => {
            return await itemIngestEndpointHelper({
              warnings: 0,
              errors: 5,
              valid: false,
            });
          })
        );
      });

      cy.findByRole('button', { name: 'Import spreadsheet' }).click();

      cy.findByText('Download Items Template').should('exist');

      cy.findByText('Next').click();

      cy.findByRole('dialog').should('be.visible');

      cy.get('.uppy-Dashboard-input').as('fileInput');

      cy.get('@fileInput')
        .eq(4)
        .selectFile(['cypress/fixtures/spreadsheets/ItemsTemplate.xlsx'], {
          force: true,
        });
      cy.startSnoopingBrowserMockedRequest();

      cy.findByText('Validate 1 file').click();

      cy.findByText(
        'Validation failed with 5 errors. A spreadsheet with highlighted issues has been downloaded.'
      ).should('exist');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/spreadsheets/items/validate',
      }).should((postRequests) => {
        expect(postRequests.length).eq(1);
      });

      cy.readFile('./cypress/downloads/ItemsTemplate-Validated.xlsx').should(
        'exist'
      );
    });

    it('displays an error and warning message when there are errors and warnings in the spreadsheet', () => {
      cy.window().its('msw').should('not.equal', undefined);
      cy.window().then((window) => {
        const { worker, http } = window.msw;

        worker.use(
          http.post('/spreadsheets/items/validate', async () => {
            return await itemIngestEndpointHelper({
              warnings: 5,
              errors: 5,
              valid: false,
            });
          })
        );
      });

      cy.findByRole('button', { name: 'Import spreadsheet' }).click();

      cy.findByText('Download Items Template').should('exist');

      cy.findByText('Next').click();

      cy.findByRole('dialog').should('be.visible');

      cy.get('.uppy-Dashboard-input').as('fileInput');

      cy.get('@fileInput')
        .eq(4)
        .selectFile(['cypress/fixtures/spreadsheets/ItemsTemplate.xlsx'], {
          force: true,
        });
      cy.startSnoopingBrowserMockedRequest();

      cy.findByText('Validate 1 file').click();

      cy.findByText(
        'Validation failed with 5 errors and 5 warnings. A spreadsheet with highlighted issues has been downloaded.'
      ).should('exist');

      cy.readFile('./cypress/downloads/ItemsTemplate-Validated.xlsx').should(
        'exist'
      );
    });

    Object.entries(itemBackendErrorMessage).forEach(
      ([key, { apiMessage, uiMessage }]) => {
        it(`displays ${key} error message`, () => {
          cy.window().its('msw').should('not.equal', undefined);
          cy.window().then((window) => {
            const { worker, http } = window.msw;

            worker.use(
              http.post('/spreadsheets/items/validate', () => {
                return HttpResponse.json(
                  { detail: apiMessage },
                  { status: 422 }
                );
              })
            );
          });

          cy.findByRole('button', { name: 'Import spreadsheet' }).click();

          cy.findByText('Download Items Template').should('exist');

          cy.findByText('Next').click();

          cy.findByRole('dialog').should('be.visible');

          cy.get('.uppy-Dashboard-input')
            .eq(4)
            .selectFile(['cypress/fixtures/spreadsheets/ItemsTemplate.xlsx'], {
              force: true,
            });

          cy.startSnoopingBrowserMockedRequest();

          cy.findByText('Validate 1 file').click();

          cy.findAllByLabelText(uiMessage).should('have.length', 2);

          cy.findByText('Upload 1 file').should('not.exist');
        });
      }
    );
  });

  describe('item spreadsheets (normal mode)', () => {
    beforeEach(() => {
      cy.visit('/systems/656da8ef9cba7a76c6f81a5d');
      cy.setMode({ admin: false });
      // Catch error to avoid the CI failing unnecessarily
      Cypress.on('uncaught:exception', (err) => {
        if (err.message.includes('ResizeObserver')) {
          return false;
        }
      });
    });

    it('validates a template', () => {
      cy.findByRole('button', { name: 'Import spreadsheet' }).click();

      cy.findByText('Download Items Template').should('exist');

      cy.findByText('Next').click();

      cy.findByRole('dialog').should('be.visible');

      cy.get('.uppy-Dashboard-input').as('fileInput');

      cy.get('@fileInput')
        .eq(4)
        .selectFile(['cypress/fixtures/spreadsheets/ItemsTemplate.xlsx'], {
          force: true,
        });
      cy.startSnoopingBrowserMockedRequest();

      cy.findByText('Validate 1 file').click();

      cy.findByText('Complete').should('be.visible');

      cy.findByText(
        'Validation complete. No errors or warnings found. Please click Next to proceed.'
      ).should('exist');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/spreadsheets/items/validate',
      }).should((postRequests) => {
        expect(postRequests.length).eq(1);
      });

      cy.findByText('Next').click();

      cy.findByText('Administrator Action Required');
    });

    it('displays a warning message when there are warnings in the spreadsheet', () => {
      cy.window().its('msw').should('not.equal', undefined);
      cy.window().then((window) => {
        const { worker, http } = window.msw;

        worker.use(
          http.post('/spreadsheets/items/validate', async () => {
            return await itemIngestEndpointHelper({
              warnings: 5,
              errors: 0,
              valid: true,
            });
          })
        );
      });

      cy.findByRole('button', { name: 'Import spreadsheet' }).click();

      cy.findByText('Download Items Template').should('exist');

      cy.findByText('Next').click();

      cy.findByRole('dialog').should('be.visible');

      cy.get('.uppy-Dashboard-input').as('fileInput');

      cy.get('@fileInput')
        .eq(4)
        .selectFile(['cypress/fixtures/spreadsheets/ItemsTemplate.xlsx'], {
          force: true,
        });
      cy.startSnoopingBrowserMockedRequest();

      cy.findByText('Validate 1 file').click();

      cy.findByText('Complete').should('be.visible');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/spreadsheets/items/validate',
      }).should((postRequests) => {
        expect(postRequests.length).eq(1);
      });

      cy.findByText(
        'Validation completed with 5 warnings. A spreadsheet highlighting the warnings has been downloaded. Please click Next to proceed.'
      ).should('exist');

      cy.readFile('./cypress/downloads/ItemsTemplate-Validated.xlsx').should(
        'exist'
      );
    });

    it('displays an error message when there are errors in the spreadsheet', () => {
      cy.window().its('msw').should('not.equal', undefined);
      cy.window().then((window) => {
        const { worker, http } = window.msw;

        worker.use(
          http.post('/spreadsheets/items/validate', async () => {
            return await itemIngestEndpointHelper({
              warnings: 0,
              errors: 5,
              valid: false,
            });
          })
        );
      });

      cy.findByRole('button', { name: 'Import spreadsheet' }).click();

      cy.findByText('Download Items Template').should('exist');

      cy.findByText('Next').click();

      cy.findByRole('dialog').should('be.visible');

      cy.get('.uppy-Dashboard-input').as('fileInput');

      cy.get('@fileInput')
        .eq(4)
        .selectFile(['cypress/fixtures/spreadsheets/ItemsTemplate.xlsx'], {
          force: true,
        });
      cy.startSnoopingBrowserMockedRequest();

      cy.findByText('Validate 1 file').click();

      cy.findByText('Complete').should('be.visible');

      cy.findBrowserMockedRequests({
        method: 'POST',
        url: '/spreadsheets/items/validate',
      }).should((postRequests) => {
        expect(postRequests.length).eq(1);
      });

      cy.findByText(
        'Validation failed with 5 errors. A spreadsheet with highlighted issues has been downloaded.'
      ).should('exist');

      cy.readFile('./cypress/downloads/ItemsTemplate-Validated.xlsx').should(
        'exist'
      );
    });

    it('displays an error and warning message when there are errors and warnings in the spreadsheet', () => {
      cy.window().its('msw').should('not.equal', undefined);
      cy.window().then((window) => {
        const { worker, http } = window.msw;

        worker.use(
          http.post('/spreadsheets/items/validate', async () => {
            return await itemIngestEndpointHelper({
              warnings: 5,
              errors: 5,
              valid: false,
            });
          })
        );
      });

      cy.findByRole('button', { name: 'Import spreadsheet' }).click();

      cy.findByText('Download Items Template').should('exist');

      cy.findByText('Next').click();

      cy.findByRole('dialog').should('be.visible');

      cy.get('.uppy-Dashboard-input').as('fileInput');

      cy.get('@fileInput')
        .eq(4)
        .selectFile(['cypress/fixtures/spreadsheets/ItemsTemplate.xlsx'], {
          force: true,
        });

      cy.findByText('Validate 1 file').click();

      cy.startSnoopingBrowserMockedRequest();

      cy.findByText(
        'Validation failed with 5 errors and 5 warnings. A spreadsheet with highlighted issues has been downloaded.'
      ).should('exist');

      cy.readFile('./cypress/downloads/ItemsTemplate-Validated.xlsx').should(
        'exist'
      );
    });

    Object.entries(itemBackendErrorMessage).forEach(
      ([key, { apiMessage, uiMessage }]) => {
        it(`displays ${key} error message`, () => {
          cy.window().its('msw').should('not.equal', undefined);
          cy.window().then((window) => {
            const { worker, http } = window.msw;

            worker.use(
              http.post('/spreadsheets/items/validate', () => {
                return HttpResponse.json(
                  { detail: apiMessage },
                  { status: 422 }
                );
              })
            );
          });

          cy.findByRole('button', { name: 'Import spreadsheet' }).click();

          cy.findByText('Download Items Template').should('exist');

          cy.findByText('Next').click();

          cy.findByRole('dialog').should('be.visible');

          cy.get('.uppy-Dashboard-input')
            .eq(4)
            .selectFile(['cypress/fixtures/spreadsheets/ItemsTemplate.xlsx'], {
              force: true,
            });
          cy.findByText('Validate 1 file').click();
          cy.startSnoopingBrowserMockedRequest();

          cy.findAllByLabelText(uiMessage).should('have.length', 2);

          cy.findByText('Validate 1 file').should('not.exist');
        });
      }
    );
  });
});
