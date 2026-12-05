/* Resize the question/answer study panes without wiping either pane's state. */
export function bindSplitResize({
  workspace,
  splitter,
  queVar = "--que-share",
  ansVar = "--ans-share",
  storageKey = "primarymaths.split.ratio",
  defaultShare = 50,
  onRatioCommit = null,
} = {}) {
  if (!workspace || !splitter) return { display() {}, save() {} };
  const stacked = matchMedia("(max-width: 740px)");
  const preferred = { side: defaultShare, stack: defaultShare };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    for (const mode of ["side", "stack"]) {
      if (Number.isFinite(saved[mode])) preferred[mode] = saved[mode];
    }
  } catch { /* private mode */ }
  let effective = defaultShare;
  let pointer = null;
  const mode = () => (stacked.matches ? "stack" : "side");
  const dividerSize = () => (stacked.matches ? splitter.offsetHeight : splitter.offsetWidth);

  function display(value) {
    if (workspace.dataset.mode && workspace.dataset.mode !== "both") return;
    const { width, height } = workspace.getBoundingClientRect();
    const size = (stacked.matches ? height : width) - dividerSize();
    if (size <= 0) return;
    const minimum = Math.min(45, (stacked.matches ? 140 : 180) / size * 100);
    effective = Math.min(100 - minimum, Math.max(minimum, value));
    workspace.style.setProperty(queVar, `${effective}fr`);
    workspace.style.setProperty(ansVar, `${100 - effective}fr`);
    splitter.setAttribute("aria-orientation", stacked.matches ? "horizontal" : "vertical");
    splitter.setAttribute("aria-valuemin", String(Math.floor(minimum)));
    splitter.setAttribute("aria-valuemax", String(Math.ceil(100 - minimum)));
    splitter.setAttribute("aria-valuenow", String(Math.round(effective)));
    splitter.setAttribute("aria-valuetext", `Question ${Math.round(effective)}%`);
  }

  function save() {
    preferred[mode()] = effective;
    try { localStorage.setItem(storageKey, JSON.stringify(preferred)); } catch { /* private mode */ }
    onRatioCommit?.();
  }

  function move(event) {
    const rect = workspace.getBoundingClientRect();
    const offset = stacked.matches ? event.clientY - rect.top : event.clientX - rect.left;
    const size = stacked.matches ? rect.height : rect.width;
    const divider = dividerSize();
    display((offset - divider / 2) / (size - divider) * 100);
  }

  splitter.addEventListener("pointerdown", (event) => {
    if (pointer !== null || event.button !== 0) return;
    if (workspace.dataset.mode && workspace.dataset.mode !== "both") return;
    event.preventDefault();
    splitter.focus({ preventScroll: true });
    pointer = event.pointerId;
    splitter.setPointerCapture(pointer);
    workspace.classList.add("resizing");
  });
  splitter.addEventListener("pointermove", (event) => {
    if (event.pointerId === pointer) move(event);
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    splitter.addEventListener(name, (event) => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      workspace.classList.remove("resizing");
      save();
    });
  }
  splitter.addEventListener("dblclick", () => { display(defaultShare); save(); });
  splitter.addEventListener("keydown", (event) => {
    const minus = stacked.matches ? "ArrowUp" : "ArrowLeft";
    const plus = stacked.matches ? "ArrowDown" : "ArrowRight";
    const values = { [minus]: effective - 3, [plus]: effective + 3, Home: 0, End: 100 };
    if (!(event.key in values)) return;
    event.preventDefault();
    display(values[event.key]);
    save();
  });
  const resize = () => { if (pointer === null) display(preferred[mode()]); };
  new ResizeObserver(resize).observe(workspace);
  stacked.addEventListener("change", resize);
  resize();
  return { display, save, effective: () => effective };
}
