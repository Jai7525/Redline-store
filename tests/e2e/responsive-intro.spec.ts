import { test, expect } from "@playwright/test";

test.describe("REDLINE Responsive Cinematic Intro & Background Loop", () => {
  const desktopViewports = [
    { name: "Desktop 1920x1080", width: 1920, height: 1080 },
    { name: "Desktop 1440x900", width: 1440, height: 900 },
    { name: "Desktop 1366x768", width: 1366, height: 768 },
  ];

  const mobilePortraitViewports = [
    { name: "Tablet Portrait 1024x1366", width: 1024, height: 1366 },
    { name: "Tablet Portrait 768x1024", width: 768, height: 1024 },
    { name: "Mobile 430x932", width: 430, height: 932 },
    { name: "Mobile 390x844", width: 390, height: 844 },
    { name: "Mobile 375x812", width: 375, height: 812 },
    { name: "Mobile 360x800", width: 360, height: 800 },
  ];

  for (const vp of desktopViewports) {
    test(`${vp.name}: loads desktop 16:9 1080p video only and fills viewport`, async ({
      page,
    }) => {
      const requestedVideos: string[] = [];
      const failedRequests: string[] = [];
      const consoleErrors: string[] = [];

      page.on("request", (req) => {
        if (req.url().includes("/videos/")) requestedVideos.push(req.url());
      });
      page.on("response", (res) => {
        if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
      });
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");

      const intro = page.locator('[data-testid="responsive-intro"]');
      await expect(intro).toBeVisible();
      await expect(intro).toHaveAttribute("data-video-variant", "desktop");
      await expect(intro).toHaveAttribute("data-intro-phase", "film");

      const video = intro.locator("video");
      await expect(video.locator('source[type="video/webm"]')).toHaveAttribute(
        "src",
        "/videos/redline-desktop-intro.webm"
      );
      await expect(video.locator('source[type="video/mp4"]')).toHaveAttribute(
        "src",
        "/videos/redline-desktop-intro.mp4"
      );

      await expect
        .poll(async () => video.evaluate((el: HTMLVideoElement) => el.currentTime), {
          timeout: 6000,
        })
        .toBeGreaterThan(0);

      const props = await video.evaluate((el: HTMLVideoElement) => {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        return {
          muted: el.muted,
          playsInline: el.playsInline,
          controls: el.controls,
          autoplay: el.autoplay,
          videoWidth: el.videoWidth,
          videoHeight: el.videoHeight,
          objectFit: style.objectFit,
          rectWidth: Math.round(rect.width),
          rectHeight: Math.round(rect.height),
        };
      });

      expect(props.muted).toBe(true);
      expect(props.playsInline).toBe(true);
      expect(props.controls).toBe(false);
      expect(props.autoplay).toBe(true);
      expect(props.videoWidth).toBe(1920);
      expect(props.videoHeight).toBe(1080);
      expect(props.objectFit).toBe("cover");
      expect(props.rectWidth).toBe(vp.width);
      expect(props.rectHeight).toBe(vp.height);

      expect(requestedVideos.some((u) => u.includes("redline-desktop-intro"))).toBe(true);
      expect(requestedVideos.some((u) => u.includes("redline-mobile-intro"))).toBe(false);
      expect(failedRequests).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }

  for (const vp of mobilePortraitViewports) {
    test(`${vp.name}: loads mobile 9:16 1080p video only and fills viewport`, async ({
      page,
    }) => {
      const requestedVideos: string[] = [];
      const failedRequests: string[] = [];
      const consoleErrors: string[] = [];

      page.on("request", (req) => {
        if (req.url().includes("/videos/")) requestedVideos.push(req.url());
      });
      page.on("response", (res) => {
        if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
      });
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");

      const intro = page.locator('[data-testid="responsive-intro"]');
      await expect(intro).toBeVisible();
      await expect(intro).toHaveAttribute("data-video-variant", "mobile");

      const video = intro.locator("video");
      await expect(video.locator('source[type="video/webm"]')).toHaveAttribute(
        "src",
        "/videos/redline-mobile-intro.webm"
      );
      await expect(video.locator('source[type="video/mp4"]')).toHaveAttribute(
        "src",
        "/videos/redline-mobile-intro.mp4"
      );

      await expect
        .poll(async () => video.evaluate((el: HTMLVideoElement) => el.currentTime), {
          timeout: 6000,
        })
        .toBeGreaterThan(0);

      const props = await video.evaluate((el: HTMLVideoElement) => {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        return {
          muted: el.muted,
          playsInline: el.playsInline,
          controls: el.controls,
          autoplay: el.autoplay,
          videoWidth: el.videoWidth,
          videoHeight: el.videoHeight,
          objectFit: style.objectFit,
          rectWidth: Math.round(rect.width),
          rectHeight: Math.round(rect.height),
        };
      });

      expect(props.muted).toBe(true);
      expect(props.playsInline).toBe(true);
      expect(props.controls).toBe(false);
      expect(props.autoplay).toBe(true);
      expect(props.videoWidth).toBe(1080);
      expect(props.videoHeight).toBe(1920);
      expect(props.objectFit).toBe("cover");
      expect(props.rectWidth).toBe(vp.width);
      expect(props.rectHeight).toBe(vp.height);

      expect(requestedVideos.some((u) => u.includes("redline-mobile-intro"))).toBe(true);
      expect(requestedVideos.some((u) => u.includes("redline-desktop-intro"))).toBe(false);
      expect(failedRequests).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }

  test("Switches video variant dynamically on orientation change", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const intro = page.locator('[data-testid="responsive-intro"]');
    await expect(intro).toHaveAttribute("data-video-variant", "mobile");
    await expect(intro.locator('source[type="video/mp4"]')).toHaveAttribute(
      "src",
      "/videos/redline-mobile-intro.mp4"
    );

    await page.setViewportSize({ width: 844, height: 390 });
    await expect(intro).toHaveAttribute("data-video-variant", "desktop");
    await expect(intro.locator('source[type="video/mp4"]')).toHaveAttribute(
      "src",
      "/videos/redline-desktop-intro.mp4"
    );
  });

  test("Keeps video running as dimmed background loop after intro ends and replays Phase 1 on refresh", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/");

    const intro = page.locator('[data-testid="responsive-intro"]');
    await expect(intro).toHaveAttribute("data-intro-phase", "film");

    const video = intro.locator("video");
    await expect
      .poll(async () => video.evaluate((el: HTMLVideoElement) => el.readyState), {
        timeout: 6000,
      })
      .toBeGreaterThanOrEqual(1);

    await video.evaluate((el: HTMLVideoElement) => {
      if (Number.isFinite(el.duration) && el.duration > 0.3) {
        el.currentTime = el.duration - 0.15;
      } else {
        el.dispatchEvent(new Event("ended"));
      }
    });

    await expect(intro).toHaveAttribute("data-intro-phase", "background", {
      timeout: 4000,
    });
    await expect(page.locator('button:has-text("SKIP INTRO")')).toHaveCount(0);

    const loopState = await video.evaluate((el: HTMLVideoElement) => ({
      loop: el.loop,
      paused: el.paused,
      muted: el.muted,
    }));
    expect(loopState.loop).toBe(true);
    expect(loopState.paused).toBe(false);
    expect(loopState.muted).toBe(true);

    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator('header nav a:has-text("DROPS")')).toBeVisible();

    const overflow = await page.evaluate(() => document.body.style.overflow);
    expect(overflow).toBe("");

    await page.locator("#drops").scrollIntoViewIfNeeded();
    await page.locator("#hero").scrollIntoViewIfNeeded();
    await expect(intro).toHaveAttribute("data-intro-phase", "background");

    await page.reload();
    await expect(page.locator('[data-testid="responsive-intro"]')).toHaveAttribute(
      "data-intro-phase",
      "film"
    );
  });

  test("Escape key skips intro to background loop cleanly", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const intro = page.locator('[data-testid="responsive-intro"]');
    await expect(intro).toHaveAttribute("data-video-variant", "desktop");
    await expect(intro).toHaveAttribute("data-intro-phase", "film");

    await page.keyboard.press("Escape");
    await expect(intro).toHaveAttribute("data-intro-phase", "background", {
      timeout: 3000,
    });
    await expect(page.locator("h1")).toContainText(/Darkness Has A Dress Code/i);

    const isLooping = await intro.locator("video").evaluate((el: HTMLVideoElement) => ({
      loop: el.loop,
      paused: el.paused,
    }));
    expect(isLooping.loop).toBe(true);
    expect(isLooping.paused).toBe(false);
  });

  test("Respects prefers-reduced-motion by revealing homepage immediately", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page.locator('button:has-text("SKIP INTRO")')).toHaveCount(0);
    await expect(page.locator("h1")).toBeVisible();
  });
});
