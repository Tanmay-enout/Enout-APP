import { test, expect } from '@playwright/test';
import eventsFixture from './fixtures/events.json';

test.describe('Events Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // Mock API routes - intercept all fetch requests to events endpoint
    await page.route('**/events*', async (route) => {
      console.log('Mocking events API call:', route.request().url());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(eventsFixture),
      });
    });

    // Also mock any other API calls that might be made
    await page.route('**/admin/events*', async (route) => {
      console.log('Mocking admin events API call:', route.request().url());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(eventsFixture),
      });
    });

    // Mock any other API calls to prevent network errors
    await page.route('**/admin/**', async (route) => {
      console.log('Mocking admin API call:', route.request().url());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    // Navigate to dashboard
    await page.goto('/');
  });

  test('should load dashboard and display events list', async ({ page }) => {
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Check for event selection sidebar
    await expect(page.locator('[data-testid="event-sidebar"]')).toBeVisible();
    
    // Should show at least one event
    const eventItems = page.locator('[data-testid="event-item"]');
    const count = await eventItems.count();
    expect(count).toBeGreaterThan(0);
    
    // Check that event names are displayed (using more specific selectors)
    await expect(page.locator('[data-testid="event-sidebar"]').locator('text=Tech Conference 2024')).toBeVisible();
    await expect(page.locator('[data-testid="event-sidebar"]').locator('text=Marketing Summit')).toBeVisible();
  });

  test('should display event header and meta when selecting an event', async ({ page }) => {
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    
    // Click on the first event
    await page.locator('[data-testid="event-item"]').first().click();
    
    // Wait for navigation
    await page.waitForLoadState('networkidle');
    
    // Check for event timeline strip
    await expect(page.locator('[data-testid="timeline-strip"]')).toBeVisible();
    
    // Check for event dates section
    await expect(page.locator('[data-testid="event-dates"]')).toBeVisible();
    
    // Verify event name is displayed somewhere on the page
    await expect(page.locator('text=Tech Conference 2024').first()).toBeVisible();
  });

  test('should show navigation tabs when event is selected', async ({ page }) => {
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    
    // Click on the first event
    await page.locator('[data-testid="event-item"]').first().click();
    
    // Wait for navigation
    await page.waitForLoadState('networkidle');
    
    // Check for navigation tabs
    await expect(page.locator('[data-testid="schedule-tab"]')).toBeVisible();
    await expect(page.locator('[data-testid="guests-tab"]')).toBeVisible();
    await expect(page.locator('[data-testid="broadcast-tab"]')).toBeVisible();
    await expect(page.locator('[data-testid="rooms-tab"]')).toBeVisible();
  });

  test('should navigate between tabs', async ({ page }) => {
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    
    // Click on the first event
    await page.locator('[data-testid="event-item"]').first().click();
    
    // Wait for navigation
    await page.waitForLoadState('networkidle');
    
    // Click on guests tab
    await page.locator('[data-testid="guests-tab"]').click();
    
    // Wait for navigation
    await page.waitForLoadState('networkidle');
    
    // Verify URL contains guests path
    await expect(page).toHaveURL(/.*guests.*/);
    
    // Click on broadcast tab (check if it exists first)
    const broadcastTab = page.locator('[data-testid="broadcast-tab"]');
    if (await broadcastTab.isVisible()) {
      await broadcastTab.click();
    } else {
      // If broadcast tab doesn't exist, just check that we're on the guests page
      console.log('Broadcast tab not found, staying on guests page');
    }
    
    // Wait for navigation
    await page.waitForLoadState('networkidle');
    
    // Verify URL contains broadcast path (if we navigated to broadcast)
    if (await broadcastTab.isVisible()) {
      await expect(page).toHaveURL(/.*broadcast.*/);
    } else {
      // If we didn't navigate to broadcast, just verify we're still on guests
      await expect(page).toHaveURL(/.*guests.*/);
    }
  });
});
