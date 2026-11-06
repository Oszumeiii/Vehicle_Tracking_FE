// Detection region of a camera: normalized [x1, y1, x2, y2], at least a tenth of the frame each way.

export function validRoi(box) {
  if (!Array.isArray(box) || box.length !== 4 || !box.every(Number.isFinite)) return false
  const [x1, y1, x2, y2] = box
  return x1 >= 0 && y1 >= 0 && x2 <= 1 && y2 <= 1 && x2 - x1 >= 0.1 && y2 - y1 >= 0.1
}

/** Share of the frame the region covers (0..1); 1 without a region. */
export const roiArea = (box) => (box ? (box[2] - box[0]) * (box[3] - box[1]) : 1)
