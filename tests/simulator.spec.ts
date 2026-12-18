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

    await expect(page.locator('.appnav button[data-page="electricalPage"]')).toHaveCount(0);

    const pages = [
      'partsPage',
      'operationPage',
      'maintenancePage',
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

    // Press Sheet 58 Power Request so 230V AC / 24V DC supply rails energize after 1s delay
    await page.evaluate(() => {
      document.getElementById('hardPowerReqBtn')?.click();
    });

    // Verify Sheet 4 DOLD 1A4.1 & Motor Protection 1A4.2 (A1/A2/T1/T2) paths are live
    await expect(page.locator('#dbEsDoldSupply')).toHaveClass(/live/);
    await expect(page.locator('#dbEsDoldJumpers')).toHaveClass(/live/);
    await expect(page.locator('#dbEsProtSupply')).toHaveClass(/live/);
    await expect(page.locator('#dbEsProtTherm')).toHaveClass(/live/);
    await expect(page.locator('#dbEsFanFeed')).toHaveClass(/live/);
    await expect(page.locator('#dbBladeK57')).toHaveClass(/open/);

    // Grant Start Permission at Left Console, reset safety, and start main motor (closes 1K5.7 13-14)
    await page.evaluate(() => {
      document.getElementById('hardStartPermBtn')?.click();
      document.getElementById('hardSafetyReset')?.click();
      document.getElementById('hardPow')?.click();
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
    const ladderEstopBtn = page.locator('[data-hard-safety-fault="estop-ladder"]');
    await ladderEstopBtn.click();
    await expect(page.locator('#hardSafetyLamp')).toHaveClass(/tripped/);
    await page.locator('#hardSafetyRestore').click();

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
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(250);
    await page.keyboard.up('KeyD');
    await expect(page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="safety"]')).toHaveClass(/selected/);
    await expect(page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="control"]')).not.toHaveClass(/selected/);

    // Switching back to 3D view hides the Electrical live tab and restores the 3D viewport
    await page.locator('#vGL').click();
    await expect(page.locator('#vGL')).toHaveClass(/act/);
    await expect(page.locator('#liveElectricalTab')).not.toHaveClass(/act/);
    await expect(page.locator('#liveElectricalPane')).toBeHidden();
    await expect(page.locator('#gl')).toBeVisible();

    // Verify OEM Sheet 16 & 56 WW0–WW7 limit switch strip renders and hits each switch singularly by tip distance
    await expect(page.locator('#hardWwStrip .ww-pill')).toHaveCount(7);
    await expect(page.locator('#hm_swl b')).toHaveText('45 t');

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

  test('Crane Operation runs exclusively in Hard Mode with full OEM controls and Electrical Live schematics', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');
    await page.locator('#homePage .menu-card[data-open="operationPage"]').click();
    await expect(page.locator('#operationPage')).toHaveAttribute('data-op-mode', 'hard');
    await expect(page.locator('#opModeBar')).toHaveCount(0);
    await expect(page.locator('#easyControlsWrap')).toHaveCount(0);
    await expect(page.locator('[data-op-mode-btn]')).toHaveCount(0);
    await expect(page.locator('#hardControlsWrap')).toBeVisible();
    const hardStoreMode = await page.evaluate(() => window.__nmfStore?.getState().operationMode);
    expect(hardStoreMode).toBe('hard');
    const hardInitialAngle = await page.evaluate(() => (window as unknown as { S: { a: number } }).S.a);
    expect(hardInitialAngle).toBe(55);

    // Verify Crane selector is removed and separate Sheet 58 Power Request Controller exists below Lever Controllers
    await expect(page.locator('#hardCraneSelector')).toHaveCount(0);
    await expect(page.locator('#hardPowerReqPanel')).toBeVisible();
    await expect(page.locator('#hardPowerReqBtn')).toBeVisible();
    await expect(page.locator('#hardPowerReqOffBtn')).toBeVisible();
    await expect(page.locator('#hardPowerAvailLamp')).toBeVisible();
    await expect(page.locator('#hardPowerAvailLamp')).not.toHaveClass(/on/);
    await expect(page.locator('#hardStartPermBtn')).toBeVisible();
    await expect(page.locator('#hardStartPermBtn')).toBeDisabled();
    await expect(page.locator('#hardSafetyReset')).toBeVisible();
    await expect(page.locator('#hardSafetyRestore')).toBeVisible();
    await expect(page.locator('#hardSafetyPanel [data-hard-safety-fault]')).toHaveCount(8);
    await expect(page.locator('#hardSafetyPanel [data-hard-safety-fault="estop-panel"]')).toHaveCount(0);
    await expect(page.locator('#pilotSupply24vFlow')).not.toHaveClass(/live/);

    // Latching Power Request OFF blocks Power Request
    await page.locator('#hardPowerReqOffBtn').click();
    await expect(page.locator('#hardPowerReqOffBtn')).toHaveClass(/active/);
    await page.locator('#hardPowerReqBtn').dispatchEvent('pointerdown');
    await expect(page.locator('#hardPowerReqBtn')).toHaveClass(/pressed/);
    await page.locator('#hardPowerReqBtn').dispatchEvent('pointerup');
    await expect(page.locator('#hardPowerReqBtn')).not.toHaveClass(/pressed/);
    await expect(page.locator('#hardPowerAvailLamp')).not.toHaveClass(/on/);
    await expect(page.locator('#hardStartPermBtn')).toBeDisabled();

    // Release Power Request OFF, then press non-latching Power Request -> lights Power Available after 1s delay & enables Start Perm
    await page.locator('#hardPowerReqOffBtn').click();
    await expect(page.locator('#hardPowerReqOffBtn')).not.toHaveClass(/active/);
    await page.locator('#hardPowerReqBtn').dispatchEvent('pointerdown');
    await expect(page.locator('#hardPowerReqBtn')).toHaveClass(/pressed/);
    await page.locator('#hardPowerReqBtn').dispatchEvent('pointerup');
    await expect(page.locator('#hardPowerReqBtn')).not.toHaveClass(/pressed/);
    await expect(page.locator('#hardPowerAvailLamp')).toHaveClass(/pending/);
    await expect(page.locator('#hardPowerAvailLamp')).not.toHaveClass(/on/);
    await expect(page.locator('#hardPowerAvailLamp')).toHaveClass(/on/, { timeout: 3000 });
    await expect(page.locator('#hardPowerAvailText')).toHaveText('POWER AVAILABLE');
    await expect(page.locator('#hardStartPermBtn')).toBeEnabled();
    await expect(page.locator('#hmLampStartRel')).not.toHaveClass(/on/);
    await page.locator('#hardStartPermBtn').click();
    await expect(page.locator('#hardStartPermBtn')).toHaveClass(/active/);
    await expect(page.locator('#hmLampStartRel')).toHaveClass(/on/);
    await expect(page.locator('#pilotSupply24vFlow')).toHaveClass(/live/);

    // Verify Hard Mode keybinds: K toggles Load Step 45t/40t, L toggles High Speed, Space holds By-Pass Fast Speed
    await page.keyboard.press('KeyK');
    await expect(page.locator('#hmLampLoad40')).toHaveClass(/on/);
    await page.keyboard.press('KeyK');
    await expect(page.locator('#hmLampLoad45')).toHaveClass(/on/);
    await page.keyboard.press('KeyL');
    await expect(page.locator('#hardHs')).toContainText('Hi-Spd OFF');
    await page.keyboard.down('Space');
    await expect(page.locator('#hardFastBypass')).toHaveClass(/active/);
    await expect(page.locator('#hmLampHighSpeed')).toHaveClass(/on/);
    await page.keyboard.up('Space');
    await expect(page.locator('#hardFastBypass')).not.toHaveClass(/active/);
    await page.keyboard.press('Numpad2');
    await expect(page.locator('#hardCabinLight')).toHaveClass(/active/);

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

    // Verify all 6 Hard Mode outer tabs (26 sheets) are visible and Sheet 5 -> Sheet 15 power-granted chain animates
    await expect(page.locator('#nmfDraftingBoard .db-tabs [data-dbtab^="hard"]')).toHaveCount(6);
    await expect(page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="hardPower"]')).toBeVisible();
    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="hardPower"]').click();
    await expect(page.locator('#dbHardSheets')).toBeVisible();
    // Verify Blatt 3 (1T3.1 & 24VDC PSUs): whole diagram immediately energized when Power Available light is lit
    await page.locator('#dbHardSubtabs [data-hard-blatt="3"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-03\.png$/);
    for (const id of ['#dbB3PrimaryFlow', '#dbB3Sec28Flow', '#dbB3Sec230Flow', '#dbB3Psu1Flow', '#dbB3Psu2Flow', '#dbB3Psu3Flow', '#dbB3Psu4Flow']) {
      await expect(page.locator(id)).toHaveClass(/live/);
    }
    await page.locator('#dbHardSubtabs [data-hard-blatt="5"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-05\.png$/);
    await expect(page.locator('#dbHardSheetCanvas .pz-toolbar')).toBeVisible();
    await expect(page.locator('#dbB5K86Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB5Coil4Flow')).toHaveClass(/live/);
    await expect(page.locator('#dbB5Sr5Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB5Sr6Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB5Coil5Flow')).toHaveClass(/live/);
    await expect(page.locator('#dbB5Coil6Flow')).toHaveClass(/live/);

    // Verify Blatt 58 (Slip Ring): Ready for Start contactor & Power Available Signal lamp lit together with controller
    await page.locator('#dbHardSubtabs [data-hard-blatt="58"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-58\.png$/);
    await expect(page.locator('#dbB58ReadyStartFlow')).toHaveClass(/live/);
    await expect(page.locator('#dbB58ReadyStartCoil')).toHaveClass(/live/);
    await expect(page.locator('#dbB58PowerAvailFlow')).toHaveClass(/live/);
    await expect(page.locator('#dbB58PowerAvailLampGlow')).toHaveClass(/live/);

    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="hardPlcCore"]').click();
    await page.locator('#dbHardSubtabs [data-hard-blatt="8"]').click();
    await expect(page.locator('#dbB8K86Flow')).toHaveClass(/live/);
    await expect(page.locator('#dbB8Q05Term')).toHaveClass(/live/);

    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="hardPlcIn"]').click();
    await page.locator('#dbHardSubtabs [data-hard-blatt="15"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-15\.png$/);
    await expect(page.locator('#dbB15K55Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB15K56Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB15K55Out')).toHaveClass(/live/);
    await expect(page.locator('#dbB15K56Out')).toHaveClass(/live/);
    await expect(page.locator('#hardLamps .lamp', { hasText: 'Power' })).toHaveClass(/on/);
    await expect(page.locator('#hardLamps .lamp', { hasText: 'Start Rel' })).toHaveClass(/on/);

    // Verify Sheet 15 HW1–HW6 actuate and energize per Sheet 56 jib-tip distance from crane center
    for (let n = 1; n <= 6; n++) {
      await expect(page.locator(`#dbB15Hw${n}Blade`)).toHaveClass(/closed/);
      await expect(page.locator(`#dbB15Hw${n}Out`)).toHaveClass(/live/);
    }
    const setRadius = async (r: number) => {
      await page.evaluate((radius) => {
        const S = (window as unknown as { S: { a: number } }).S;
        S.a = (Math.acos((radius - 2.2) / 27.8) * 180) / Math.PI;
      }, r);
    };
    await setRadius(24.1);
    await expect(page.locator('#dbB15Hw4Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB15Hw4Out')).toHaveClass(/dead/);
    await expect(page.locator('#dbB15Hw3Blade')).toHaveClass(/closed/);
    await setRadius(26.5);
    await expect(page.locator('#dbB15Hw3Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB15Hw3Out')).toHaveClass(/dead/);
    await expect(page.locator('#dbB15Hw1Blade')).toHaveClass(/closed/);
    await setRadius(29.5);
    await expect(page.locator('#dbB15Hw1Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB15Hw1Out')).toHaveClass(/dead/);
    await expect(page.locator('#dbB15Hw2Blade')).toHaveClass(/closed/);
    await page.evaluate(() => {
      (window as unknown as { S: { a: number } }).S.a = 9.5;
    });
    await expect(page.locator('#dbB15Hw2Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB15Hw2Out')).toHaveClass(/dead/);
    await page.evaluate(() => {
      (window as unknown as { S: { a: number } }).S.a = 0.0;
    });
    await expect(page.locator('#dbB15Hw6Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB15Hw6Out')).toHaveClass(/dead/);
    await page.evaluate(() => {
      const S = (window as unknown as { S: { a: number; z: number } }).S;
      S.a = 55;
      S.z = 8;
    });

    // Verify Blatt 18 3S18.4 (0=40t / 1=45t) latching switch flow
    await page.locator('#dbHardSubtabs [data-hard-blatt="18"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-18\.png$/);
    await expect(page.locator('#dbB18S184Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB18S184Out')).toHaveClass(/live/);
    await expect(page.locator('#dbB18I04Term')).toHaveClass(/live/);
    await page.locator('#hardMode').click();
    await expect(page.locator('#dbB18S184Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB18S184Out')).toHaveClass(/dead/);
    await expect(page.locator('#dbB18I04Term')).toHaveClass(/dead/);
    await page.locator('#hardMode').click();
    await expect(page.locator('#dbB18S184Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB18S184Out')).toHaveClass(/live/);

    // Verify Blatt 18 3S18.3 (0-35t Fast) -> Blatt 26 1K26.1 -> Hoisting 3.10 fast speed
    // Note: KeyL earlier turned Hi-Spd OFF; clicking #hardHs latches Hi-Spd ON
    await expect(page.locator('#dbB18S183Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB18S183Out')).toHaveClass(/dead/);
    await page.locator('#hardHs').click();
    await expect(page.locator('#dbB18S183Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB18S183Out')).toHaveClass(/live/);
    await expect(page.locator('#dbB18I03Term')).toHaveClass(/live/);

    // Verify Blatt 19 (2S19.1 Jib Up/Down, 2S19.2 Slew Left/Right, 3S19.4 Parkposition)
    await page.locator('#dbHardSubtabs [data-hard-blatt="19"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-19\.png$/);
    await expect(page.locator('#dbB19JibUpBlade')).toHaveClass(/open/);
    await page.keyboard.down('KeyS');
    await expect(page.locator('#dbB19JibUpBlade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB19JibUpOut')).toHaveClass(/live/);
    await page.keyboard.up('KeyS');
    await page.keyboard.down('KeyW');
    await expect(page.locator('#dbB19JibDnBlade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB19JibDnOut')).toHaveClass(/live/);
    await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyA');
    await expect(page.locator('#dbB19SlewLBlade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB19SlewLOut')).toHaveClass(/live/);
    await page.keyboard.up('KeyA');
    await page.keyboard.down('KeyD');
    await expect(page.locator('#dbB19SlewRBlade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB19SlewROut')).toHaveClass(/live/);
    await page.keyboard.up('KeyD');
    await page.locator('#hardStowJib').click();
    await expect(page.locator('#dbB19ParkBlade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB19ParkOut')).toHaveClass(/live/);
    await page.locator('#hardStowJib').click();
    await expect(page.locator('#dbB19ParkBlade')).toHaveClass(/open/);

    // Verify Blatt 21 (3.4/4.4/5.4 feed pressure cut off at switch; 3.5 & 3.6 continuous unloaded, 3.6 cuts off 0-40t, both cut off at 45t)
    await page.locator('#dbHardSubtabs [data-hard-blatt="21"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-21\.png$/);
    await expect(page.locator('#dbB21P34Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB21P44Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB21P54Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB21P34Out')).toHaveClass(/dead/);
    await expect(page.locator('#dbB21P35Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB21P35Out')).toHaveClass(/live/);
    await expect(page.locator('#dbB21P36Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB21P36Out')).toHaveClass(/live/);
    await page.evaluate(() => {
      (window as unknown as { S: { c: { m: number } | null } }).S.c = { m: 28 };
    });
    await expect(page.locator('#dbB21P36Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB21P36Out')).toHaveClass(/dead/);
    await expect(page.locator('#dbB21P35Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB21P35Out')).toHaveClass(/live/);
    await page.evaluate(() => {
      (window as unknown as { S: { c: { m: number } | null } }).S.c = { m: 45 };
    });
    await expect(page.locator('#dbB21P35Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB21P35Out')).toHaveClass(/dead/);
    await expect(page.locator('#dbB21P36Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB21P36Out')).toHaveClass(/dead/);
    await page.evaluate(() => {
      (window as unknown as { S: { c: { m: number } | null } }).S.c = null;
    });
    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="hardBrakes"]').click();
    await page.locator('#dbHardSubtabs [data-hard-blatt="26"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-26\.png$/);
    await expect(page.locator('#dbB26K261Flow')).toHaveClass(/live/);
    await expect(page.locator('#dbB26Q15Term')).toHaveClass(/live/);
    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="control"]').click();
    await page.locator('#dbOemControl [data-oem-control="hoist"]').click();
    await expect(page.locator('#dbControlFast')).toHaveClass(/live/);

    // Verify Blatt 37 SR4/SR5 slip ring -> 1F37.1 -> 2L1/2L2-Aux & 1E37.1 floodlight glow
    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="hardAux"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-37\.png$/);
    await expect(page.locator('#dbB37SlipRingFlow')).toHaveClass(/live/);
    await expect(page.locator('#dbB37F371Flow')).toHaveClass(/live/);
    await expect(page.locator('#dbB37F371P1')).toHaveClass(/closed/);
    await expect(page.locator('#dbB37F371P2')).toHaveClass(/closed/);
    await expect(page.locator('#dbB37FloodFlow')).toHaveClass(/dead/);
    await expect(page.locator('#dbB37LampGlow')).toHaveClass(/off/);
    await page.locator('#hardFloodLight').click();
    await expect(page.locator('#dbB37FloodFlow')).toHaveClass(/live/);
    await expect(page.locator('#dbB37LampGlow')).toHaveClass(/live/);
    await page.locator('#hardFloodLight').click();
    await expect(page.locator('#dbB37LampGlow')).toHaveClass(/off/);

    // Verify Blatt 38 cabin light latching switch 3S38.2 -> 1K38.3 -> 1E38.1 glow
    await page.locator('#dbHardSubtabs [data-hard-blatt="38"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-38\.png$/);
    await expect(page.locator('#dbB38S2Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB38K383Flow')).toHaveClass(/live/);
    await expect(page.locator('#dbB38K383Top')).toHaveClass(/closed/);
    await expect(page.locator('#dbB38K383Bot')).toHaveClass(/closed/);
    await expect(page.locator('#dbB38CabinLampGlow')).toHaveClass(/live/);
    await page.locator('#hardCabinLight').click();
    await expect(page.locator('#hardCabinLight')).not.toHaveClass(/active/);
    await expect(page.locator('#dbB38S2Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB38K383Flow')).toHaveClass(/dead/);
    await expect(page.locator('#dbB38CabinLampGlow')).toHaveClass(/off/);
    await page.locator('#hardCabinLight').click();
    await expect(page.locator('#dbB38CabinLampGlow')).toHaveClass(/live/);

    // Verify Blatt 40 2X40.1/1H40.1 sockets & lamp + 1E40.1 & 1E40.2 crane floodlights have live current flow and light glow after power is granted
    await page.locator('#dbHardSubtabs [data-hard-blatt="40"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-40\.png$/);
    await expect(page.locator('#dbB40SocketsFlow')).toHaveClass(/live/);
    await expect(page.locator('#dbB40SwitchboardLampGlow')).toHaveClass(/live/);
    await expect(page.locator('#dbB40FloodFlow')).toHaveClass(/live/);
    await expect(page.locator('#dbB40Lamp1Glow')).toHaveClass(/live/);
    await expect(page.locator('#dbB40Lamp2Glow')).toHaveClass(/live/);

    // Verify Blatt 30 Wandlerblock (1A30.1) and non-latching Horn (3S30.1 -> 1H30.4)
    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="hardMonitors"]').click();
    await page.locator('#dbHardSubtabs [data-hard-blatt="30"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-30\.png$/);
    await expect(page.locator('#dbB30WandlerSupply')).toHaveClass(/live/);
    await expect(page.locator('#dbB30WandlerCt')).toHaveClass(/live/);
    await expect(page.locator('#dbB30S301Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB30HornFlow')).toHaveClass(/dead/);
    await expect(page.locator('#dbB30HornWave')).toHaveClass(/off/);
    await page.locator('#hardHornBtn').dispatchEvent('pointerdown');
    await expect(page.locator('#dbB30S301Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB30HornFlow')).toHaveClass(/live/);
    await expect(page.locator('#dbB30HornWave')).toHaveClass(/live/);
    await page.locator('#hardHornBtn').dispatchEvent('pointerup');
    await expect(page.locator('#dbB30S301Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB30HornFlow')).toHaveClass(/dead/);
    await expect(page.locator('#dbB30HornWave')).toHaveClass(/off/);

    // Verify Blatt 32 whole circuit has live current flow after power is granted
    await page.locator('#dbHardSubtabs [data-hard-blatt="32"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-32\.png$/);
    await expect(page.locator('#dbB32SupplyRails')).toHaveClass(/live/);
    await expect(page.locator('#dbB32AuxRails')).toHaveClass(/live/);
    await expect(page.locator('#dbB32K321Coil')).toHaveClass(/live/);
    await expect(page.locator('#dbB32P321Flow')).toHaveClass(/live/);
    await expect(page.locator('#dbB32P322Flow')).toHaveClass(/live/);
    await expect(page.locator('#dbB32A321Flow')).toHaveClass(/live/);

    // Verify Blatt 24 (1K24.1–1K24.5) & Blatt 31 (4.6, 5.5, 3.8) energize when releasing lever after moving
    await page.locator('#hardPow').click();
    await page.evaluate(() => {
      (window as unknown as { S: { start: number } }).S.start = 0;
    });
    await page.keyboard.down('ArrowUp');
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.keyboard.up('ArrowUp');
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="hardBrakes"]').click();
    await page.locator('#dbHardSubtabs [data-hard-blatt="24"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-24\.png$/);
    for (const id of ['#dbB24K1', '#dbB24K2', '#dbB24K3', '#dbB24K4', '#dbB24K5']) {
      await expect(page.locator(id)).toHaveClass(/live/);
    }
    await page.locator('#dbHardSubtabs [data-hard-blatt="31"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-31\.png$/);
    for (const id of ['#dbB31K241Blade', '#dbB31K242Blade', '#dbB31K243Blade', '#dbB31K244Blade', '#dbB31K245Blade']) {
      await expect(page.locator(id)).toHaveClass(/closed/);
    }
    await expect(page.locator('#dbB31JibBrk')).toHaveClass(/live/);
    await expect(page.locator('#dbB31SlewBrk')).toHaveClass(/live/);
    await expect(page.locator('#dbB31HoistBrk')).toHaveClass(/live/);

    // Verify Blatt 22 (1K5.1 Oil Cooler 1 & 1K5.2 Oil Cooler 2 auxiliary contacts energize I1.1.0.1.0 when motor runs)
    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="hardPlcIn"]').click();
    await page.locator('#dbHardSubtabs [data-hard-blatt="22"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-22\.png$/);
    await expect(page.locator('#dbB22K51Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB22K52Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB22K51Out')).toHaveClass(/live/);
    await expect(page.locator('#dbB22K52Out')).toHaveClass(/live/);
    await expect(page.locator('#dbB22CoolerOut')).toHaveClass(/live/);

    // Verify Blatt 12 (all 8 contacts open, flow stops at contacts) & Blatt 13 (1K24.3/4/5 closed on lever release & 1Q2.3/1K5.3 closed for Gear Oil Cooler)
    await page.locator('#dbHardSubtabs [data-hard-blatt="12"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-12\.png$/);
    await expect(page.locator('#dbB12Feeds')).toHaveClass(/live/);
    for (let i = 0; i < 8; i++) {
      await expect(page.locator(`#dbB12Blade${i}`)).toHaveClass(/open/);
      await expect(page.locator(`#dbB12Out${i}`)).toHaveClass(/dead/);
    }
    await page.locator('#dbHardSubtabs [data-hard-blatt="13"]').click();
    await expect(page.locator('#dbHardSheetImg')).toHaveAttribute('src', /blatt-13\.png$/);
    await expect(page.locator('#dbB13K243Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB13K244Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB13K245Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB13K243Out')).toHaveClass(/live/);
    await expect(page.locator('#dbB13K244Out')).toHaveClass(/live/);
    await expect(page.locator('#dbB13K245Out')).toHaveClass(/live/);
    await expect(page.locator('#dbB13Q23Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB13K53Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB13GearOut')).toHaveClass(/live/);

    // Verify editable Sea Waves -> 1A7.1 Heeling sensor (Sheet 7) -> 3° blinking (Control Lever Heel 3 degrees + Sheet 28 2H28.3) -> 5° contactor (Sheet 29 1K29.1) -> Control Lever Heel 5 degrees + Sheet 30 2H30.1 blinking lamp + 2H30.2 siren
    await expect(page.locator('#hmLampHeel3')).toContainText('Heel 3 degrees');
    await expect(page.locator('#hmLampHeel5')).toContainText('Heel 5 degrees');
    await page.locator('#seaWaveInput').fill('3.5');
    await expect(page.locator('#hmLampHeel3')).toHaveClass(/on/);
    await expect(page.locator('#hmLampHeel3')).toHaveClass(/blink/);
    await expect(page.locator('#hmLampHeel5')).not.toHaveClass(/on/);
    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="hardMonitors"]').click();
    await page.locator('#dbHardSubtabs [data-hard-blatt="28"]').click();
    await expect(page.locator('#dbB28H3Flow')).toHaveClass(/live/);
    await expect(page.locator('#dbB28H3Glow')).toHaveClass(/blink/);

    await page.locator('#seaWaveInput').fill('5.5');
    await expect(page.locator('#hmLampHeel5')).toHaveClass(/on/);
    await expect(page.locator('#hmLampHeel5')).toHaveClass(/blink/);
    await page.locator('#dbHardSubtabs [data-hard-blatt="29"]').click();
    await expect(page.locator('#dbB29K291Flow')).toHaveClass(/live/);
    await expect(page.locator('#dbB29K291Coil')).toHaveClass(/live/);
    await page.locator('#dbHardSubtabs [data-hard-blatt="30"]').click();
    await expect(page.locator('#dbB30K291Blade')).toHaveClass(/closed/);
    await expect(page.locator('#dbB30Heel5Flow')).toHaveClass(/live/);
    await expect(page.locator('#dbB30Heel5LampGlow')).toHaveClass(/blink/);
    await expect(page.locator('#dbB30Heel5SirenWave')).toHaveClass(/live/);
    await page.locator('#seaWaveInput').fill('0');
    await expect(page.locator('#dbB30K291Blade')).toHaveClass(/open/);
    await expect(page.locator('#dbB30Heel5SirenWave')).toHaveClass(/off/);

    await page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="safety"]').click();
    await expect(page.locator('#nmfDraftingBoard .db-tabs [data-dbtab="safety"]')).toHaveClass(/selected/);
  });

  test('Learning modules (Parts, Maintenance, Troubleshooting, Assessment) work interactively', async ({ page }) => {
    await page.goto('/');

    // Parts Explorer (clickable image regions + hover part name labels)
    await page.locator('#homePage .menu-card[data-open="partsPage"]').click();
    const expectedParts: Array<[string, string]> = [
      ['jib', 'BOOM/JIB'],
      ['hookBlock', 'Hook Block'],
      ['wireRope', 'Wire Rope'],
      ['cabin', "Operator's Control Cabin"],
      ['slewingPlatform', 'Slewing Platform'],
      ['pedestal', 'Pedestal'],
      ['machinery', 'Machinery Housing'],
    ];
    for (const [partKey, label] of expectedParts) {
      const zone = page.locator(`#partsPage .crane-part-zone[data-part="${partKey}"]`);
      await expect(zone).toBeVisible();
      await zone.dispatchEvent('pointerenter');
      await expect(page.locator('#cranePartHoverLabel')).toHaveClass(/visible/);
      await expect(page.locator('#cranePartHoverLabel')).toHaveText(label);
      await zone.click({ force: true });
      await expect(page.locator('#partDetail h3')).toBeVisible();
    }
    await page.locator('#partsPage .part-chip').first().click();
    await expect(page.locator('#partsPage .parts-side')).toBeVisible();

    // Maintenance Checklist (OEM electrical & electronics frequency tabs)
    await page.locator('.appnav button[data-page="maintenancePage"]').click();
    await expect(page.locator('#maintenancePage .maint-tab')).toHaveCount(7);
    const firstCheck = page.locator('#maintenancePage .maint-item input[type="checkbox"]').first();
    await firstCheck.check();
    await expect(firstCheck).toBeChecked();
    await page.locator('#maintenancePage .maint-tab[data-maint="semiannual"]').click();
    await expect(page.locator('#maintTitle')).toContainText(/slip ring/i);
    await page.locator('#maintenancePage .maint-tab[data-maint="hours500"]').click();
    await expect(page.locator('#maintTitle')).toContainText(/500/i);
    await page.locator('#maintenancePage .maint-tab[data-maint="biennial"]').click();
    await expect(page.locator('#maintTitle')).toContainText(/float switch/i);

    // Troubleshooting Lab
    await page.locator('.appnav button[data-page="troubleshootingPage"]').click();
    await page.locator('.ts-tab[data-ts="solenoid"]').click();
    await expect(page.locator('#ts-title')).toContainText(/solenoid/i);

    // Knowledge Assessment (15-question quiz across 3 sections)
    await page.locator('.appnav button[data-page="assessmentPage"]').click();
    await expect(page.locator('#assessmentQuiz .assessment-card')).toHaveCount(15);
    await expect(page.locator('#assessmentQuiz .assessment-section')).toHaveCount(3);
    const answers = ['B', 'C', 'C', 'B', 'C', 'B', 'C', 'B', 'B', 'A', 'C', 'B', 'C', 'A', 'C'];
    for (let i = 0; i < answers.length; i++) {
      await page.locator(`input[name="q${i + 1}"][value="${answers[i]}"]`).check();
    }
    await page.locator('#checkAnswer').click();
    await expect(page.locator('#answerFeedback')).toContainText('15 / 15 (100%)');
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
