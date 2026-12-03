import { test, expect } from "@playwright/test";

test.describe("REDLINE Responsive Cinematic Intro", () => {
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
    test(`${vp.name}: loads desktop 16:9 video only and fills viewport`, async ({ page }) => {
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

      const video = intro.locator("video");
      await expect(video).toHaveAttribute("src", "/videos/redline-desktop-intro.mp4");

      const props = await video.evaluate((el: HTMLVideoElement) => {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        return {
          muted: el.muted,
          playsInline: el.playsInline,
          controls: el.controls,
          autoplay: el.autoplay,
          objectFit: style.objectFit,
          rectWidth: Math.round(rect.width),
          rectHeight: Math.round(rect.height),
        };
      });

      expect(props.muted).toBe(true);
      expect(props.playsInline).toBe(true);
      expect(props.controls).toBe(false);
      expect(props.autoplay).toBe(true);
      expect(props.objectFit).toBe("cover");
      expect(props.rectWidth).toBe(vp.width);
      expect(props.rectHeight).toBe(vp.height);

      // Verify video actively advances playback
      await expect
        .poll(async () => video.evaluate((el: HTMLVideoElement) => el.currentTime), {
          timeout: 6000,
        })
        .toBeGreaterThan(0);

      expect(requestedVideos.some((u) => u.includes("redline-desktop-intro.mp4"))).toBe(true);
      expect(requestedVideos.some((u) => u.includes("redline-mobile-intro.mp4"))).toBe(false);
      expect(failedRequests).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }

  for (const vp of mobilePortraitViewports) {
    test(`${vp.name}: loads mobile 9:16 video only and fills viewport`, async ({ page }) => {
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
      await expect(video).toHaveAttribute("src", "/videos/redline-mobile-intro.mp4");

      const props = await video.evaluate((el: HTMLVideoElement) => {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        return {
          muted: el.muted,
          playsInline: el.playsInline,
          controls: el.controls,
          autoplay: el.autoplay,
          objectFit: style.objectFit,
          rectWidth: Math.round(rect.width),
          rectHeight: Math.round(rect.height),
        };
      });

      expect(props.muted).toBe(true);
      expect(props.playsInline).toBe(true);
      expect(props.controls).toBe(false);
      expect(props.autoplay).toBe(true);
      expect(props.objectFit).toBe("cover");
      expect(props.rectWidth).toBe(vp.width);
      expect(props.rectHeight).toBe(vp.height);

      // Verify mobile portrait video does not trigger desktop video download
      expect(requestedVideos.some((u) => u.includes("redline-mobile-intro.mp4"))).toBe(true);
      expect(requestedVideos.some((u) => u.includes("redline-desktop-intro.mp4"))).toBe(false);
      expect(failedRequests).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }

  test("Switches video variant dynamically on orientation change", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const intro = page.locator('[data-testid="responsive-intro"]');
    await expect(intro).toHaveAttribute("data-video-variant", "mobile");
    await expect(intro.locator("video")).toHaveAttribute(
      "src",
      "/videos/redline-mobile-intro.mp4"
    );

    // Rotate device to landscape
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(intro).toHaveAttribute("data-video-variant", "desktop");
    await expect(intro.locator("video")).toHaveAttribute(
      "src",
      "/videos/redline-desktop-intro.mp4"
    );
  });

  test("Auto-transitions when video ends, does not restart in session, replays on refresh", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/");

    const intro = page.locator('[data-testid="responsive-intro"]');
    await expect(intro).toBeVisible();

    const video = intro.locator("video");
    await expect
      .poll(async () => video.evaluate((el: HTMLVideoElement) => el.readyState), {
        timeout: 6000,
      })
      .toBeGreaterThanOrEqual(1);

    // Seek near end of intro so natural `ended` event triggers smoothly
    await video.evaluate((el: HTMLVideoElement) => {
      if (Number.isFinite(el.duration) && el.duration > 0.3) {
        el.currentTime = el.duration - 0.15;
      } else {
        el.dispatchEvent(new Event("ended"));
      }
    });

    // Intro should unmount cleanly after fade-out transition
    await expect(intro).toBeHidden({ timeout: 4000 });
    await expect(intro).toHaveCount(0);

    // Homepage hero & navigation should be revealed and unlocked
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator('header nav a:has-text("DROPS")')).toBeVisible();

    const overflow = await page.evaluate(() => document.body.style.overflow);
    expect(overflow).toBe("");

    // Navigating sections in same session must NOT restart intro
    await page.locator("#drops").scrollIntoViewIfNeeded();
    await page.locator("#hero").scrollIntoViewIfNeeded();
    await expect(page.locator('[data-testid="responsive-intro"]')).toHaveCount(0);

    // Full page refresh MUST replay intro from beginning
    await page.reload();
    await expect(page.locator('[data-testid="responsive-intro"]')).toBeVisible();
  });

  test("Escape key skips intro cleanly without blocking navigation", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const intro = page.locator('[data-testid="responsive-intro"]');
    await expect(intro).toBeVisible();
    await expect(intro).toHaveAttribute("data-video-variant", "desktop");

    await page.keyboard.press("Escape");
    await expect(intro).toHaveCount(0, { timeout: 3000 });
    await expect(page.locator("h1")).toContainText(/Darkness Has A Dress Code/i);
  });

  test("Respects prefers-reduced-motion by skipping fullscreen intro", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page.locator('[data-testid="responsive-intro"]')).toHaveCount(0);
    await expect(page.locator("h1")).toBeVisible();
  });
});
