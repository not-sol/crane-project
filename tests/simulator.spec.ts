import { test, expect } from '@playwright/test';

test.describe('NMF DKII Marine Crane ETO Training Simulator', () => {
  test('loads cleanly with zero console or page errors and navigates all 10 pages via Zustand', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore headless WebGL software fallback or offline external Google Fonts in sandbox
        if (!text.includes('WebGL') && !text.includes('ERR_INTERNET_DISCONNECTED')) {
          errors.push(`console.error: ${text}`);
        }
      }
    });

    await page.goto('/');
    await expect(page.locator('header.app-header h1')).toContainText('NMF DKII Marine Crane');

    // Navigation bar is hidden on Home tab
    await expect(page.locator('nav.appnav')).toBeHidden();

    // Enter first tab via Home menu card; navigation bar becomes visible
    await page.locator('#homePage .menu-card[data-open="introPage"]').click();
    await expect(page.locator('#introPage')).toHaveClass(/active/);
    await expect(page.locator('nav.appnav')).toBeVisible();

    const pages = [
      'partsPage',
      'operationPage',
      'maintenancePage',
      'electricalPage',
      'troubleshootingPage',
      'assessmentPage',
      'homePage',
    ];

    for (const pageId of pages) {
      await page.locator(`.appnav button[data-page="${pageId}"]`).click();
      await expect(page.locator(`#${pageId}`)).toHaveClass(/active/);
      const storePage = await page.evaluate(() => window.__nmfStore?.getState().activePage);
      expect(storePage).toBe(pageId);
    }

    // Returning to Home tab hides the navigation bar again
    await expect(page.locator('nav.appnav')).toBeHidden();

    expect(errors).toEqual([]);
  });

  test('Safety Circuit tab renders white English QElectroTech SVG with transparent overlay, Panzoom, and Floating UI inspector', async ({ page }) => {
    await page.goto('/');
    await page.locator('#homePage .menu-card[data-open="electricalPage"]').click();
    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="safety"]').click();

    // Verify English CAD SVG image is loaded and visible
    const pilotImg = page.locator('#pilotCardPanel .pilot-canvas img');
    await expect(pilotImg).toBeVisible();
    await expect(pilotImg).toHaveAttribute('src', /oem-pilot-card-en.*\.svg$/);

    const imgMetrics = await pilotImg.evaluate((el: HTMLImageElement) => ({
      complete: el.complete,
      naturalWidth: el.naturalWidth,
      rectWidth: el.getBoundingClientRect().width,
      rectHeight: el.getBoundingClientRect().height,
    }));
    expect(imgMetrics.complete).toBe(true);
    expect(imgMetrics.naturalWidth).toBeGreaterThan(1000);
    expect(imgMetrics.rectWidth).toBeGreaterThan(200);
    expect(imgMetrics.rectHeight).toBeGreaterThan(100);

    // Verify overlay SVG background is transparent (never hiding the drawing)
    const overlayBg = await page.locator('#pilotCardOverlay').evaluate((el) => {
      return window.getComputedStyle(el).backgroundColor;
    });
    expect(overlayBg).toBe('rgba(0, 0, 0, 0)');

    // Verify @panzoom/panzoom toolbar zooms and resets cleanly
    const pzToolbar = page.locator('#pilotCardPanel .pilot-canvas .pz-toolbar');
    await expect(pzToolbar).toBeVisible();
    await expect(pzToolbar.locator('.pz-scale')).toHaveText('100%');
    await pzToolbar.locator('button[aria-label="Zoom in schematic"]').click();
    await expect(pzToolbar.locator('.pz-scale')).not.toHaveText('100%');
    await pzToolbar.locator('.pz-btn--reset').click();
    await expect(pzToolbar.locator('.pz-scale')).toHaveText('100%');

    // Verify @floating-ui/dom inspector popover opens on hover over IEC device button
    const coolerBtn = page.locator('[data-pilot-fault="cooler1"]');
    await coolerBtn.hover();
    const popover = page.locator('#nmfFloatingInspector');
    await expect(popover).toBeVisible();
    await expect(popover).toContainText('1Q2.1');
    await expect(popover).toContainText('Sheet 36 / 62');

    // Triggering a fault illuminates the animated SVG overlay conductor
    const oilTempBtn = page.locator('[data-pilot-fault="oilTemp"]');
    await oilTempBtn.click();
    await expect(page.locator('#pilotOilTempFlow')).toHaveClass(/live/);

    // Emergency Stop Circuit Sheet 4 is a sub-tab within Safety Circuit
    await expect(page.locator('#dbSafetyEstopPanel')).toBeHidden();
    await page.locator('#dbSafety [data-safety-subtab="estop"]').click();
    await expect(page.locator('#dbSafety [data-safety-subtab="estop"]')).toHaveClass(/active/);
    await expect(page.locator('#dbSafetyEstopPanel')).toBeVisible();
    await expect(page.locator('#pilotCardPanel')).toBeHidden();
    const estopImg = page.locator('#dbSafetyEstopPanel .db-oem-sheet-img');
    await expect(estopImg).toBeVisible();
    await expect(estopImg).toHaveAttribute('src', /oem-safety-sheet4-en.*\.svg$/);

    // Verify Sheet 4 DOLD 1A4.1 & Motor Protection 1A4.2 (A1/A2/T1/T2) paths are live
    await expect(page.locator('#dbEsDoldSupply')).toHaveClass(/live/);
    await expect(page.locator('#dbEsDoldJumpers')).toHaveClass(/live/);
    await expect(page.locator('#dbEsProtSupply')).toHaveClass(/live/);
    await expect(page.locator('#dbEsProtTherm')).toHaveClass(/live/);
    await expect(page.locator('#dbEsFanFeed')).toHaveClass(/live/);
    await expect(page.locator('#dbBladeK57')).toHaveClass(/open/);

    // Starting the main motor closes 1K5.7 (13-14) and energizes 1M4.1 fan & 1P4.1 hour counter
    await page.evaluate(() => {
      document.getElementById('craneSelector')?.click();
      document.getElementById('safetyReset')?.click();
      document.getElementById('bPow')?.click();
    });
    await expect(page.locator('#dbBladeK57')).toHaveClass(/closed/);
    await expect(page.locator('#dbEsFanLoad')).toHaveClass(/live/);

    // Switch to Limit Switch Jib (Sheet 16) sub-tab and verify image, overlay, and live WW0–WW7 state
    await page.locator('#dbSafety [data-safety-subtab="jiblimit"]').click();
    await expect(page.locator('#dbSafety [data-safety-subtab="jiblimit"]')).toHaveClass(/active/);
    await expect(page.locator('#dbSafetyJibLimitPanel')).toBeVisible();
    await expect(page.locator('#dbSafetyEstopPanel')).toBeHidden();
    const jibImg = page.locator('#dbSafetyJibLimitPanel .db-oem-sheet-img');
    await expect(jibImg).toBeVisible();
    await expect(jibImg).toHaveAttribute('src', /oem-sheet16-jib-limits.*\.png$/);
    const jibMetrics = await jibImg.evaluate((el: HTMLImageElement) => ({
      complete: el.complete,
      naturalWidth: el.naturalWidth,
      rectWidth: el.getBoundingClientRect().width,
    }));
    expect(jibMetrics.complete).toBe(true);
    expect(jibMetrics.naturalWidth).toBeGreaterThan(1000);
    expect(jibMetrics.rectWidth).toBeGreaterThan(200);
    await expect(page.locator('#dbJlOut2')).toHaveClass(/live/);
    await expect(page.locator('#dbJlOut6')).toHaveClass(/live/);
    await expect(page.locator('#dbSafetyJibLimitPanel .pz-toolbar')).toBeVisible();

    // Switch back to Pilot Print Card sub-tab
    await page.locator('#dbSafety [data-safety-subtab="pilot"]').click();
    await expect(page.locator('#pilotCardPanel')).toBeVisible();
    await expect(page.locator('#dbSafetyEstopPanel')).toBeHidden();
    await expect(page.locator('#dbSafetyJibLimitPanel')).toBeHidden();
  });

  test('OEM Control Circuit Sheets 33-35 render white CAD SVGs with wire-aligned overlays, Panzoom, and Floating UI inspector', async ({ page }) => {
    await page.goto('/');
    await page.locator('#homePage .menu-card[data-open="electricalPage"]').click();
    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="control"]').click();

    const ctrlImg = page.locator('#dbOemControlImage');
    const ctrlOverlay = page.locator('#dbOemControlFlow');
    await expect(ctrlImg).toBeVisible();
    await expect(ctrlOverlay).toHaveAttribute('viewBox', '0 0 2105 1488');

    // Verify overlay background is transparent
    const overlayBg = await ctrlOverlay.evaluate((el) => window.getComputedStyle(el).backgroundColor);
    expect(overlayBg).toBe('rgba(0, 0, 0, 0)');

    // Check Sheet 33 (Hoisting), Sheet 34 (Jib), Sheet 35 (Slewing)
    const sheets = [
      { key: 'hoist', file: /oem-sheet33-hoist-control\.svg$/, chip: 'ctrl-1A33', tag: '1A33.1' },
      { key: 'jib', file: /oem-sheet34-jib-control\.svg$/, chip: 'ctrl-1A34', tag: '1A34.1' },
      { key: 'slew', file: /oem-sheet35-slew-control\.svg$/, chip: 'ctrl-1A35', tag: '1A35.1' },
    ];

    for (const s of sheets) {
      await page.locator(`#dbOemControl [data-oem-control="${s.key}"]`).click();
      await expect(ctrlImg).toHaveAttribute('src', s.file);
      const metrics = await ctrlImg.evaluate((el: HTMLImageElement) => ({
        complete: el.complete,
        naturalWidth: el.naturalWidth,
        rectWidth: el.getBoundingClientRect().width,
      }));
      expect(metrics.complete).toBe(true);
      expect(metrics.naturalWidth).toBeGreaterThan(1000);
      expect(metrics.rectWidth).toBeGreaterThan(200);

      // Hover IEC inspector chip and verify @floating-ui/dom popover
      const chip = page.locator(`[data-control-device="${s.chip}"]`);
      await chip.hover();
      const popover = page.locator('#nmfFloatingInspector');
      await expect(popover).toBeVisible();
      await expect(popover).toContainText(s.tag);
    }

    // Verify @panzoom/panzoom toolbar works on OEM Control canvas
    const pzToolbar = page.locator('#dbOemControlCanvas .pz-toolbar');
    await expect(pzToolbar).toBeVisible();
    await expect(pzToolbar.locator('.pz-scale')).toHaveText('100%');
    await pzToolbar.locator('button[aria-label="Zoom in schematic"]').click();
    await expect(pzToolbar.locator('.pz-scale')).not.toHaveText('100%');
    await pzToolbar.locator('.pz-btn--reset').click();
    await expect(pzToolbar.locator('.pz-scale')).toHaveText('100%');
  });

  test('Crane Operation simulator exposes Three.js OrbitControls/GLTFLoader bridge, safety interlocks, and inline Electrical live tab', async ({ page }) => {
    await page.goto('/');
    await page.locator('#homePage .menu-card[data-open="operationPage"]').click();
    await expect(page.locator('#operationPage')).toBeVisible();
    await expect(page.locator('#gl')).toBeVisible();

    // Check Zustand store and modern Three.js bridge
    const hasThree = await page.evaluate(() => Boolean(window.THREE && window.__nmfStore));
    expect(hasThree).toBe(true);

    // Test safety interlock E-stop fault injection & restore
    const panelEstopBtn = page.locator('[data-safety-fault="estop-panel"]');
    await panelEstopBtn.click();
    await expect(page.locator('#safetyLamp')).toHaveClass(/tripped/);
    await page.locator('#safetyRestore').click();

    // Verify no floating modal drawer exists; Electrical live is an inline viewport tab
    await expect(page.locator('#liveElectricalDrawer')).toHaveCount(0);
    await page.locator('#liveElectricalTab').click();
    await expect(page.locator('#liveElectricalTab')).toHaveClass(/act/);
    await expect(page.locator('#vGL')).not.toHaveClass(/act/);
    await expect(page.locator('#liveElectricalPane')).toBeVisible();
    await expect(page.locator('#ledBoardMount #nmfDraftingBoard')).toBeVisible();
    await expect(page.locator('#gl')).toBeHidden();

    // Moving the crane with keyboard keys while on Safety Circuit must NOT switch outer tab to Control Circuit
    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="safety"]').click();
    await expect(page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="safety"]')).toHaveClass(/selected/);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(250);
    await page.keyboard.up('KeyW');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(250);
    await page.keyboard.up('ArrowRight');
    await expect(page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="safety"]')).toHaveClass(/selected/);
    await expect(page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="control"]')).not.toHaveClass(/selected/);

    // Switching back to 3D view hides the Electrical live tab and restores the 3D viewport
    await page.locator('#vGL').click();
    await expect(page.locator('#vGL')).toHaveClass(/act/);
    await expect(page.locator('#liveElectricalTab')).not.toHaveClass(/act/);
    await expect(page.locator('#liveElectricalPane')).toBeHidden();
    await expect(page.locator('#gl')).toBeVisible();

    // Verify OEM Sheet 16 & 56 WW0–WW7 limit switch strip renders and hits each switch singularly by tip distance
    await expect(page.locator('#wwStrip .ww-pill')).toHaveCount(7);
    await expect(page.locator('#m_swl b')).toHaveText('45 t');

    const sweep = await page.evaluate(() => {
      const S = (window as unknown as { S: { a: number; ww: Record<string, number> } }).S;
      const D = Math.PI / 180;
      const aForR = (r: number) => Math.acos((r - 2.2) / 27.8) / D;
      const check = (a: number) => {
        S.a = a;
        return new Promise<Record<string, number>>((res) =>
          requestAnimationFrame(() => requestAnimationFrame(() => res({ ...S.ww })))
        );
      };
      return (async () => ({
        mid: await check(55),                // 18.1 m: all 1
        atWW5: await check(aForR(5.9)),      // 5.9 m: WW5=0, WW6=1, WW7=1
        atWW6: await check(aForR(4.0)),      // 4.0 m: WW5=0, WW6=0, WW7=1
        atWW7: await check(aForR(3.5)),      // 3.5 m: WW5=0, WW6=0, WW7=0
        atWW3: await check(aForR(24.1)),     // 24.1 m: WW3=0, WW2=1, WW1=1, WW0=1
        atWW2: await check(aForR(26.5)),     // 26.5 m: WW3=0, WW2=0, WW1=1, WW0=1
        atWW1: await check(aForR(29.5)),     // 29.5 m: WW3=0, WW2=0, WW1=0, WW0=1
        atWW0: await check(0.0),             // 0.0° (30.0 m): WW0=0
      }))();
    });

    expect(sweep.mid).toEqual({ WW0: 1, WW1: 1, WW2: 1, WW3: 1, WW5: 1, WW6: 1, WW7: 1 });
    expect(sweep.atWW5).toMatchObject({ WW5: 0, WW6: 1, WW7: 1 });
    expect(sweep.atWW6).toMatchObject({ WW5: 0, WW6: 0, WW7: 1 });
    expect(sweep.atWW7).toMatchObject({ WW5: 0, WW6: 0, WW7: 0 });
    expect(sweep.atWW3).toMatchObject({ WW3: 0, WW2: 1, WW1: 1, WW0: 1 });
    expect(sweep.atWW2).toMatchObject({ WW3: 0, WW2: 0, WW1: 1, WW0: 1 });
    expect(sweep.atWW1).toMatchObject({ WW3: 0, WW2: 0, WW1: 0, WW0: 1 });
    expect(sweep.atWW0).toMatchObject({ WW0: 0, WW1: 0, WW2: 0, WW3: 0 });
  });

  test('Crane Operation separates Easy and Hard modes with independent state, controls, and Electrical Live boards', async ({ page }) => {
    await page.goto('/');
    await page.locator('#homePage .menu-card[data-open="operationPage"]').click();
    await expect(page.locator('#operationPage')).toHaveAttribute('data-op-mode', 'easy');
    await expect(page.locator('#easyControlsWrap')).toBeVisible();
    await expect(page.locator('#hardControlsWrap')).toBeHidden();

    // Mutate Easy Mode crane angle
    await page.evaluate(() => {
      (window as unknown as { S: { a: number } }).S.a = 42;
    });

    // Switch to Hard Mode: independent fresh state, Hard controls visible, Easy controls hidden
    await page.locator('[data-op-mode-btn="hard"]').click();
    await expect(page.locator('#operationPage')).toHaveAttribute('data-op-mode', 'hard');
    await expect(page.locator('#hardControlsWrap')).toBeVisible();
    await expect(page.locator('#easyControlsWrap')).toBeHidden();
    const hardStoreMode = await page.evaluate(() => window.__nmfStore?.getState().operationMode);
    expect(hardStoreMode).toBe('hard');
    const hardInitialAngle = await page.evaluate(() => (window as unknown as { S: { a: number } }).S.a);
    expect(hardInitialAngle).toBe(55);

    // Verify Hard Mode safety controls (Power request, Crane selector, Safety reset, Restore, 8 fault buttons without Panel E-stop)
    await expect(page.locator('#hardPowerRequest')).toBeVisible();
    await expect(page.locator('#hardCraneSelector')).toBeVisible();
    await expect(page.locator('#hardSafetyReset')).toBeVisible();
    await expect(page.locator('#hardSafetyRestore')).toBeVisible();
    await expect(page.locator('#hardSafetyPanel [data-hard-safety-fault]')).toHaveCount(8);
    await expect(page.locator('#hardSafetyPanel [data-hard-safety-fault="estop-panel"]')).toHaveCount(0);
    await page.locator('#hardPowerRequest').click();
    await expect(page.locator('#hardPowerRequest')).toContainText('GRANTED');

    // Mutate Hard Mode crane angle and open Hard Mode Electrical Live (same full OEM board & animations)
    await page.evaluate(() => {
      (window as unknown as { S: { a: number } }).S.a = 70;
    });
    await page.locator('#liveElectricalTab').click();
    await expect(page.locator('#ledBoardMount #nmfDraftingBoard')).toBeVisible();
    await expect(page.locator('#ledBoardMount #nmfDraftingBoard')).toHaveAttribute('data-board-mode', 'hard');

    // Hard Mode exposes the 1A23.1 PLC Output sub-tab inside Control Circuit
    const plc24Tab = page.locator('#dbOemControl [data-oem-control="plc1a23"]');
    await expect(plc24Tab).toBeVisible();
    await expect(plc24Tab).toHaveText('1A23.1 PLC Output');
    await plc24Tab.click();
    await expect(plc24Tab).toHaveClass(/active/);
    await expect(page.locator('#dbOemControlImage')).toHaveAttribute('src', /oem-sheet24-plc-output-1a23\.svg/);
    await expect(page.locator('#dbControlPlc24Group')).not.toHaveClass(/hidden/);
    await expect(page.locator('#dbPlc24Ch6')).toHaveClass(/live/);
    await expect(page.locator('#dbPlc24Coil6')).toHaveClass(/live/);
    await expect(page.locator('#dbOemControlInspectorBar .oem-iec-chip')).toHaveCount(8);

    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="safety"]').click();
    await expect(page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="safety"]')).toHaveClass(/selected/);

    // Switch back to Easy Mode: Easy state (42°), Easy controls, and Easy Electrical tab are preserved independently
    await page.locator('[data-op-mode-btn="easy"]').click();
    await expect(page.locator('#operationPage')).toHaveAttribute('data-op-mode', 'easy');
    await expect(page.locator('#easyControlsWrap')).toBeVisible();
    await expect(page.locator('#hardControlsWrap')).toBeHidden();
    const easyRestoredAngle = await page.evaluate(() => (window as unknown as { S: { a: number } }).S.a);
    expect(easyRestoredAngle).toBe(42);
    await expect(page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="control"]')).toHaveClass(/selected/);
    await expect(plc24Tab).toBeHidden();
    await expect(page.locator('#dbOemControlImage')).toHaveAttribute('src', /oem-sheet33-hoist-control\.svg/);
  });

  test('Learning modules (Parts, Maintenance, Troubleshooting, Assessment) work interactively', async ({ page }) => {
    await page.goto('/');

    // Parts Explorer
    await page.locator('#homePage .menu-card[data-open="partsPage"]').click();
    await page.locator('#partsPage .part-chip').first().click();
    await expect(page.locator('#partsPage .parts-side')).toBeVisible();

    // Maintenance Checklist
    await page.locator('.appnav button[data-page="maintenancePage"]').click();
    const firstCheck = page.locator('#maintenancePage .maint-item input[type="checkbox"]').first();
    await firstCheck.check();
    await expect(firstCheck).toBeChecked();

    // Troubleshooting Lab
    await page.locator('.appnav button[data-page="troubleshootingPage"]').click();
    await page.locator('.ts-tab[data-ts="solenoid"]').click();
    await expect(page.locator('#ts-title')).toContainText(/solenoid/i);

    // Knowledge Assessment
    await page.locator('.appnav button[data-page="assessmentPage"]').click();
    await page.locator('input[name="q1"][value="a"]').check();
    await page.locator('#checkAnswer').click();
    await expect(page.locator('#answerFeedback')).toContainText(/correct/i);
  });

  test('Responsive mobile layout has no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth - window.innerWidth;
    });
    expect(overflow).toBeLessThanOrEqual(2);
  });
});
