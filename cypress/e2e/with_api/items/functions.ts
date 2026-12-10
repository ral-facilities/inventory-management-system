export const modifyItem = (
  values: Partial<{
    editIndex: number;
    serialNumber: string;
    assetNumber: string;
    purchaseOrderNumber: string;
    warrantyEndDate: string;
    deliveredDate: string;
    isDefective: string;
    usageStatus: string;
    notes: string;
    substrate: string;
    diameter: string;
    wavelengthRange: string;
    broken: string;
    system: string;
  }>,
  ignoreChecks?: boolean
) => {
  if (typeof values.editIndex === 'number') {
    cy.findAllByLabelText('Row Actions').eq(values.editIndex).click();

    cy.findByText('Edit').click();
  } else {
    cy.findByRole('button', { name: 'Add Item' }).click();
  }

  cy.findByLabelText('navigate to systems home').click();

  if (values.system) cy.findAllByText(values.system).first().click();
  if (typeof values.editIndex === 'number') {
    cy.findByText('Item Moving Rule Applied').should('exist');
  } else {
    cy.findByText('Item Creation Rule Applied').should('exist');
  }

  cy.findByRole('button', { name: 'Next' }).click();

  if (values.serialNumber) {
    cy.findByLabelText('Serial number').clear();
    cy.findByLabelText('Serial number').type(values.serialNumber);
  } else {
    cy.findByLabelText('Serial number').clear();
  }

  if (values.assetNumber) {
    cy.findByLabelText('Asset number').clear();
    cy.findByLabelText('Asset number').type(values.assetNumber);
  } else {
    cy.findByLabelText('Asset number').clear();
  }

  if (values.purchaseOrderNumber) {
    cy.findByLabelText('Purchase order number').clear();
    cy.findByLabelText('Purchase order number').type(
      values.purchaseOrderNumber
    );
  } else {
    cy.findByLabelText('Purchase order number').clear();
  }

  if (values.warrantyEndDate) {
    cy.findByLabelText('Warranty end date').clear();
    cy.findByLabelText('Warranty end date').type(values.warrantyEndDate);
  } else {
    cy.findByLabelText('Warranty end date').clear();
  }

  if (values.deliveredDate) {
    cy.findByLabelText('Delivered date').clear();
    cy.findByLabelText('Delivered date').type(values.deliveredDate);
  } else {
    cy.findByLabelText('Delivered date').clear();
  }

  if (values.usageStatus) {
    cy.findByLabelText('Usage status *').click();
    cy.findByRole('option', { name: values.usageStatus }).click();
  }

  if (values.isDefective) {
    cy.findByLabelText('Is defective *').click();
    cy.findByRole('option', { name: values.isDefective }).click();
  }

  if (values.notes) {
    cy.findByLabelText('Notes').clear();
    cy.findByLabelText('Notes').type(values.notes);
  } else {
    cy.findByLabelText('Notes').clear();
  }

  cy.findByRole('button', { name: 'Next' }).click();

  if (values.substrate) {
    cy.findByLabelText('Substrate *').click();
    cy.findByRole('option', { name: values.substrate }).click();
  }

  if (values.diameter) {
    cy.findAllByLabelText('Diameter (mm)').first().clear();
    cy.findAllByLabelText('Diameter (mm)').first().type(values.diameter);
  } else {
    cy.findAllByLabelText('Diameter (mm)').first().clear();
  }

  if (values.wavelengthRange) {
    cy.findByLabelText('Wavelength Range (nm) *').clear();
    cy.findByLabelText('Wavelength Range (nm) *').type(values.wavelengthRange);
  }

  if (values.broken) {
    cy.findByLabelText('Broken').click();
    cy.findByRole('option', { name: values.broken }).click();
  }

  cy.findByRole('button', { name: 'Continue' }).click();
  cy.findByLabelText('Comment *').clear();
  cy.findByLabelText('Comment *').type('A test comment');
  cy.findByRole('button', { name: 'Submit' }).click();

  if (!ignoreChecks) {
    if (values.serialNumber) {
      cy.findByText('Serial Number').scrollIntoView();
      cy.findByText(values.serialNumber).should('exist');
    }

    if (values.assetNumber) {
      cy.findByText('Asset Number').scrollIntoView();
      cy.findByText(values.assetNumber).should('exist');
    }

    if (values.purchaseOrderNumber) {
      cy.findByText('Purchase Order Number').scrollIntoView();
      cy.findByText(values.purchaseOrderNumber).should('exist');
    }
  }
};

export const editProperty = () => {
  cy.findByRole('button', { name: 'navigate to catalogue home' }).click();
  cy.findByText('Lenses').click();
  cy.findByText('Spherical Lenses').should('exist');
  cy.findByRole('button', {
    name: `Card Actions`,
  }).click();

  cy.findByRole('menuitem', {
    name: `edit Spherical Lenses catalogue category button`,
  }).click();

  cy.findAllByLabelText('Row Actions').eq(4).click();
  cy.findByLabelText('Edit property Shape as admin').click();

  cy.findByLabelText('Property Name *').clear();
  cy.findByLabelText('Property Name *').type('Type');

  cy.findByLabelText('Select Unit').click();
  cy.findByRole('option', { name: 'mm' }).click();

  cy.findByRole('button', { name: 'Add list item' }).click();
  cy.findAllByLabelText('List item').last().type('flat');

  cy.findByRole('checkbox', {
    name: 'Confirm understanding and proceed checkbox',
  }).click();

  cy.findByRole('button', { name: 'Continue' }).click();

  cy.findByLabelText('Comment *').clear();
  cy.findByLabelText('Comment *').type('A test comment');
  cy.findByRole('button', { name: 'Submit' }).click();

  cy.findByRole('button', { name: 'Close' }).click();

  cy.findByText('Spherical Lenses').click();
  cy.findByRole('progressbar').should('not.exist');
  cy.findByText('Plano-Convex Lens').click();

  cy.findByText('Type (mm)').should('exist');

  cy.findByText('Items').click();

  cy.findAllByText('MX4332424').first().click();
  cy.findByText('Type (mm)').should('exist');
  cy.findByRole('button', { name: 'items landing page actions menu' }).click();
  cy.findByText('Edit').click();
  cy.findByRole('button', { name: 'Next' }).click();
  cy.findByRole('button', { name: 'Next' }).click();
  cy.findByLabelText('Type (mm) *').click();
  cy.findByRole('option', { name: 'flat' }).click();
  cy.findByDisplayValue('flat').should('exist');

  cy.findByRole('button', { name: 'Cancel' }).click();

  cy.findByText('Items').click();
};
export const addProperty = () => {
  cy.findByRole('button', { name: 'navigate to catalogue home' }).click();
  cy.findByText('Lenses').click();
  cy.findByText('Spherical Lenses').should('exist');
  cy.findByRole('button', {
    name: `Card Actions`,
  }).click();

  cy.findByRole('menuitem', {
    name: `edit Spherical Lenses catalogue category button`,
  }).click();

  cy.findByText('Add Property').click();

  cy.findByLabelText('Property Name *').type('Shape');
  cy.findByLabelText('Select Type *').click();
  cy.findByRole('option', { name: 'Text' }).click();
  cy.findAllByLabelText('Select is mandatory?').last().click();
  cy.findByRole('option', { name: 'Yes' }).click();

  cy.findByLabelText('Select Allowed values *').click();
  cy.findByRole('option', { name: 'List' }).click();

  cy.findByRole('button', { name: 'Add list item' }).click();
  cy.findAllByLabelText('List item').eq(0).type('convex');

  cy.findByRole('button', { name: 'Add list item' }).click();
  cy.findAllByLabelText('List item').eq(1).type('concave');

  cy.findByLabelText('Select Default value *').click();

  cy.findByRole('option', { name: 'convex' }).click();
  cy.findByRole('checkbox', {
    name: 'Confirm understanding and proceed checkbox',
  }).click();

  cy.findByRole('button', { name: 'Continue' }).click();

  cy.findByLabelText('Comment *').clear();
  cy.findByLabelText('Comment *').type('A test comment');
  cy.findByRole('button', { name: 'Submit' }).click();

  cy.findByRole('button', { name: 'Close' }).click();

  cy.findByText('Spherical Lenses').click();
  cy.findByRole('progressbar').should('not.exist');
  cy.findByText('Plano-Convex Lens').click();

  cy.findByText('Shape').should('exist');
  cy.findByText('convex').should('exist');

  cy.findByText('Items').click();

  cy.findAllByText('MX4332424').first().click();
  cy.findByText('Shape').should('exist');
  cy.findByText('convex').should('exist');

  cy.findByText('Items').click();
};

export const deleteProperty = () => {
  cy.findByRole('button', { name: 'navigate to catalogue home' }).click();
  cy.findByText('Lenses').click();
  cy.findByText('Spherical Lenses').should('exist');
  cy.findByRole('button', {
    name: `Card Actions`,
  }).click();

  cy.findByRole('menuitem', {
    name: `edit Spherical Lenses catalogue category button`,
  }).click();

  cy.findAllByLabelText('Row Actions').eq(4).click();
  cy.findByLabelText('Delete property Type as admin').click();

  cy.findByRole('button', { name: 'Continue' }).should('be.disabled');

  cy.findByRole('checkbox', {
    name: 'Confirm understanding and proceed checkbox',
  }).click();

  cy.findByRole('button', { name: 'Continue' }).click();
  cy.findByRole('button', { name: 'Close' }).click();

  cy.findByText('Spherical Lenses').click();
  cy.findByRole('progressbar').should('not.exist');
  cy.findByText('Plano-Convex Lens').click();

  cy.findByText('Substrate').should('exist');
  cy.findByText('Type').should('not.exist');

  cy.findByText('Items').click();

  cy.findAllByText('MX4332424').first().click();
  cy.findByText('Substrate').should('exist');
  cy.findByText('Type').should('not.exist');

  cy.findByText('Items').click();
};

export const duplicateItem = (serialNumber: string, index: number) => {
  cy.findAllByLabelText('Row Actions').eq(index).click();
  cy.findByText(`Duplicate`).click();

  cy.findByRole('button', { name: 'navigate to systems home' }).click();

  cy.findAllByText('Storage').first().click();

  cy.findByText('No systems found').should('exist');

  cy.findAllByText('Storage').should('have.length', 1);

  cy.findByText('Item Creation Rule Applied').should('exist');

  cy.findByRole('button', { name: 'Next' }).click();
  cy.findByRole('button', { name: 'Next' }).click();
  cy.findByRole('button', { name: 'Continue' }).click();
  cy.findByLabelText('Comment *').clear();
  cy.findByLabelText('Comment *').type('A test comment');
  cy.findByRole('button', { name: 'Submit' }).click();

  cy.findAllByText(serialNumber).should('have.length.gte', 2);
};

export const deleteItem = (serialNumber: string, index: number) => {
  cy.findAllByLabelText('Row Actions').eq(index).click();
  cy.findByText(`Delete`).click();

  cy.findByRole('button', { name: 'Continue' }).click();
  cy.findByText(serialNumber).should('not.exist');
};

export const addItem = (ignoreChecks?: boolean) => {
  cy.findByText('Click here').click();
  modifyItem(
    {
      serialNumber: 'MX432424',
      assetNumber: 'PY4234324',
      purchaseOrderNumber: '234',
      warrantyEndDate: '17/02/2029',
      deliveredDate: '19/03/2022',
      isDefective: 'Yes',
      notes: 'test',
      substrate: 'N-BK7',
      diameter: '10',
      wavelengthRange: '195 - 2100',
      broken: 'False',
      system: 'Storage',
    },
    ignoreChecks
  );
};

export const editItem = () => {
  modifyItem({
    editIndex: 0,
    serialNumber: 'MX4332424',
    assetNumber: 'PY42343424',
    purchaseOrderNumber: '2334',
    warrantyEndDate: '17/02/2030',
    deliveredDate: '19/03/2024',
    isDefective: 'No',
    notes: 'tests',
    substrate: 'Fused Silica',
    diameter: '100',
    wavelengthRange: '195 - 2100',
    broken: 'True',
    system: 'optics 1',
  });
};
