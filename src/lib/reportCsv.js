function cell(value) {
  const text = String(value ?? '')
  // Prevent spreadsheet formula execution, and quote every field consistently.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

export function reportCsv(items) {
  const rows = [['Mã hồ sơ', 'Biển số', 'Trạng thái duyệt', 'Máy đọc', 'Độ tin cậy', 'Nguồn', 'Thời gian'],
    ...items.map((item) => [item.id, item.plate, item.statusLabel, item.machineStatusLabel,
      item.confidenceStatus ? item.confidenceLabel : 'Chưa có đánh giá', item.videoSource, item.timestampFormatted])]
  return '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n')
}
