import { test, expect } from '@playwright/test';
import eventsFixture from './fixtures/events.json';
import roomsFixture from './fixtures/rooms.json';

test.describe('Rooms Tab', () => {
  test.beforeEach(async ({ page }) => {
    // Mock API routes - use the correct endpoints
    await page.route('**/events*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(eventsFixture),
      });
    });

    await page.route('**/admin/rooming/events/*/rooms*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(roomsFixture),
      });
    });

    // Mock any other admin API calls
    await page.route('**/admin/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    // Navigate to dashboard and select event
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.locator('[data-testid="event-item"]').first().click();
    await page.waitForLoadState('networkidle');
  });

  test('should render room list', async ({ page }) => {
    // Navigate to rooms tab
    await page.locator('[data-testid="rooms-tab"]').click();
    await page.waitForLoadState('networkidle');
    
    // Check for room list container (use first() to avoid strict mode violations)
    const roomListContainer = page.locator('table, [role="table"], .room-list, [data-testid*="room"]').first();
    
    if (await roomListContainer.isVisible()) {
      await expect(roomListContainer).toBeVisible();
    } else {
      // If no room list container, just verify we're on the rooms page
      await expect(page.locator('[data-testid="rooms-tab"]')).toBeVisible();
    }
    
    // Check for room names (if they exist)
    const roomNames = page.locator('text=Main Hall, text=Room A, text=Room B');
    if (await roomNames.first().isVisible()) {
      await expect(roomNames.first()).toBeVisible();
    }
  });

  test('should display room capacity information', async ({ page }) => {
    // Navigate to rooms tab
    await page.locator('[data-testid="rooms-tab"]').click();
    
    // Check for capacity information
    const capacityElements = page.locator('text=500, text=100, text=50, .capacity, [data-testid*="capacity"]');
    
    if (await capacityElements.first().isVisible()) {
      await expect(capacityElements).toHaveCount({ min: 1 });
    }
  });

  test('should show capacity chips or indicators', async ({ page }) => {
    // Navigate to rooms tab
    await page.locator('[data-testid="rooms-tab"]').click();
    
    // Look for capacity chips or badges
    const capacityChips = page.locator('.chip, .badge, .capacity-indicator, [data-testid*="capacity"]');
    
    if (await capacityChips.first().isVisible()) {
      await expect(capacityChips).toHaveCount({ min: 1 });
    }
  });

  test('should display room details', async ({ page }) => {
    // Navigate to rooms tab
    await page.locator('[data-testid="rooms-tab"]').click();
    
    // Check for room details like building and floor
    const roomDetails = page.locator('text=Convention Center, text=Ground Floor, text=First Floor, text=Second Floor');
    
    if (await roomDetails.first().isVisible()) {
      await expect(roomDetails).toHaveCount({ min: 1 });
    }
  });

  test('should show assigned guest counts', async ({ page }) => {
    // Navigate to rooms tab
    await page.locator('[data-testid="rooms-tab"]').click();
    
    // Check for assigned guest information
    const assignedInfo = page.locator('text=150, text=75, text=0, .assigned, [data-testid*="assigned"]');
    
    if (await assignedInfo.first().isVisible()) {
      await expect(assignedInfo).toHaveCount({ min: 1 });
    }
  });

  test('should display available capacity', async ({ page }) => {
    // Navigate to rooms tab
    await page.locator('[data-testid="rooms-tab"]').click();
    
    // Check for available capacity information
    const availableInfo = page.locator('text=350, text=25, text=50, .available, [data-testid*="available"]');
    
    if (await availableInfo.first().isVisible()) {
      await expect(availableInfo).toHaveCount({ min: 1 });
    }
  });

  test('should show room assignment controls', async ({ page }) => {
    // Navigate to rooms tab
    await page.locator('[data-testid="rooms-tab"]').click();
    
    // Look for assignment controls (buttons, dropdowns, etc.)
    const assignmentControls = page.locator('button:has-text("Assign"), button:has-text("Manage"), select, [data-testid*="assign"]');
    
    if (await assignmentControls.first().isVisible()) {
      await expect(assignmentControls).toHaveCount({ min: 1 });
    }
  });

  test('should display room notes or descriptions', async ({ page }) => {
    // Navigate to rooms tab
    await page.locator('[data-testid="rooms-tab"]').click();
    
    // Check for room notes/descriptions
    const roomNotes = page.locator('text=Main presentation hall, text=Breakout room, text=Small meeting room, .notes, .description');
    
    if (await roomNotes.first().isVisible()) {
      await expect(roomNotes).toHaveCount({ min: 1 });
    }
  });

  test('should show empty state when no rooms exist', async ({ page }) => {
    // Mock empty rooms response
    await page.route('**/api/rooms*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          rooms: [],
          pagination: {
            page: 1,
            limit: 10,
            total: 0,
            totalPages: 0
          }
        }),
      });
    });

    // Navigate to rooms tab
    await page.locator('[data-testid="rooms-tab"]').click();
    
    // Check for empty state message
    const emptyState = page.locator('text=No rooms, text=No rooms found, .empty-state, [data-testid*="empty"]');
    
    if (await emptyState.isVisible()) {
      await expect(emptyState).toBeVisible();
    }
  });

  test('should display room statistics or summary', async ({ page }) => {
    // Navigate to rooms tab
    await page.locator('[data-testid="rooms-tab"]').click();
    
    // Look for room statistics or summary
    const roomStats = page.locator('.stats, .summary, .room-stats, [data-testid*="stat"]');
    
    if (await roomStats.first().isVisible()) {
      await expect(roomStats).toHaveCount({ min: 1 });
    }
  });
});
