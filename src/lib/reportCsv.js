function cell(value) {
  const text = String(value ?? '')
  // Prevent spreadsheet formula execution, and quote every field consistently.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

export function reportCsv(items) {
  const rows = [['Mã kết quả', 'Biển số', 'Trạng thái duyệt', 'Máy đọc', 'Độ tin cậy', 'Nguồn', 'Mốc trong video', 'Thời gian ghi nhận'],
    ...items.map((item) => [item.id, item.plate || '', item.statusLabel, item.machineStatusLabel,
      item.confidenceStatus ? item.confidenceLabel : 'Chưa có đánh giá', item.videoSource, item.videoTimeFormatted, item.timestampFormatted])]
  return '﻿' + rows.map((row) => row.map(cell).join(',')).join('\r\n')
}
