export async function celebrate() {
  const confetti = (await import("canvas-confetti")).default;
  const styles = getComputedStyle(document.documentElement);
  const toHex = (v: string) => {
    const el = document.createElement("span");
    el.style.color = v;
    document.body.appendChild(el);
    const rgb = getComputedStyle(el).color;
    el.remove();
    return rgb;
  };
  const colors = [toHex(styles.getPropertyValue("--primary")), toHex(styles.getPropertyValue("--primary-glow")), toHex(styles.getPropertyValue("--safe"))];
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.7 }, colors, disableForReducedMotion: true });
}
