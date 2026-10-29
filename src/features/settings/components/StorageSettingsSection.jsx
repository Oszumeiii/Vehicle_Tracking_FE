import { Card, Button } from '../../../ui'

export function StorageSettingsSection() {
  return (
    <Card title="Dữ liệu và bộ nhớ" icon="storage">
      <p className="text-sm text-slate-600 mb-4">Chưa có số liệu dung lượng lưu trữ. Chức năng dọn bộ nhớ chưa được hỗ trợ trong ứng dụng.</p>
      <Button variant="secondary" disabled icon="cleaning_services">Dọn bộ nhớ — chưa khả dụng</Button>
    </Card>
  )
}
export default StorageSettingsSection
