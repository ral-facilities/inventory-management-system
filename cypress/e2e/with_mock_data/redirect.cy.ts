describe('Code Redirect Page', () => {
  it('Redirects to an item page', () => {
    cy.visit('/code-redirect?type=item&entity_id=KvT2Ox7n');
    cy.url().should('include', '/items/KvT2Ox7n');
    cy.findAllByText('Cameras 1').should('exist');
  });

  it('Redirects to a system page', () => {
    cy.visit('/code-redirect?type=system&entity_id=65328f34a40ff5301575a4e3');
    cy.url().should('include', '/systems/65328f34a40ff5301575a4e3');
    cy.findAllByText('Giant laser').should('exist');
  });

  it('Fails to redirect with invalid parameters', () => {
    // Missing entity_id
    cy.visit('/code-redirect?type=item');
    cy.contains('Page not found').should('be.visible');

    // Missing type
    cy.visit('/code-redirect?entity_id=65328f34a40ff5301575a4e3');
    cy.contains('Page not found').should('be.visible');

    // Invalid type
    cy.visit('/code-redirect?type=invalid&entity_id=65328f34a40ff5301575a4e3');
    cy.contains('Page not found').should('be.visible');
  });

  it('Fails to redirect with non-existent item', () => {
    cy.visit('/code-redirect?type=item&entity_id=invalid');
    cy.contains('Page not found').should('be.visible');
    cy.getByRole('link', { name: 'catalogue home page' }).should('be.visible');
  });

  it('Fails to redirect with non-existent system', () => {
    cy.visit('/code-redirect?type=system&entity_id=invalid');
    cy.contains('Page not found').should('be.visible');
    cy.getByRole('link', { name: 'systems home page' }).should('be.visible');
  });
});
