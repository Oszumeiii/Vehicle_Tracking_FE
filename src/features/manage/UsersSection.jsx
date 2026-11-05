import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/hooks/useAuth'
import { userService } from '../users/services/userService'
import { formatDate } from '../../lib/format'
import {
  Badge, Button, Checkbox, ConfirmDialog, EmptyState, ErrorState, Field, Input, Menu, Modal, PageHeader, Select,
  SkeletonList, StatusDot, Table, Td, Th, Tr, useToast,
} from '../../ui'

const MIN_PASSWORD = 12
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function UserForm({ user, onClose, onSaved }) {
  const creating = !user
  const toast = useToast()
  const [form, setForm] = useState({ display_name: user?.display_name || '', email: '', password: '', role: user?.role || 'user', is_active: user?.is_active ?? true })
  const [touched, setTouched] = useState({})
  const [serverError, setServerError] = useState('')
  const set = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }))
  const blur = (key) => () => setTouched((value) => ({ ...value, [key]: true }))

  const errors = {
    display_name: !form.display_name.trim() && !creating ? 'Nhập tên hiển thị.' : '',
    email: creating && !EMAIL.test(form.email.trim()) ? 'Nhập email hợp lệ, ví dụ ten@congty.vn.' : '',
    password: (creating || form.password) && form.password.length < MIN_PASSWORD ? `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự (đang có ${form.password.length}).` : '',
  }
  const valid = !Object.values(errors).some(Boolean)

  const save = useMutation({
    mutationFn: () => creating
      ? userService.createUser({ email: form.email.trim().toLowerCase(), password: form.password, display_name: form.display_name.trim() || form.email.split('@')[0], role: form.role })
      : userService.patchUser(user.id, { display_name: form.display_name.trim(), role: form.role, is_active: form.is_active, ...(form.password ? { password: form.password } : {}) }),
    onSuccess: (saved) => {
      toast.success(creating ? `Đã tạo tài khoản ${saved?.email || form.email}.` : 'Đã lưu thay đổi tài khoản.')
      onSaved()
    },
    onError: (error) => setServerError(error.status === 409 ? (creating ? 'Email này đã có tài khoản.' : 'Không thể khoá hoặc hạ quyền quản trị viên cuối cùng.') : error.message),
  })

  const submit = (event) => {
    event.preventDefault()
    setTouched({ display_name: true, email: true, password: true })
    setServerError('')
    if (valid) save.mutate()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={creating ? 'Thêm tài khoản' : 'Sửa tài khoản'}
      description={creating ? 'Người dùng đăng nhập bằng email và mật khẩu này.' : user.email}
      footer={<><Button onClick={onClose}>Huỷ</Button><Button type="submit" form="user-form" variant="primary" loading={save.isPending}>{creating ? 'Tạo tài khoản' : 'Lưu thay đổi'}</Button></>}
    >
      <form id="user-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
        {creating && (
          <Field label="Email" required error={touched.email && errors.email}>
            {(props) => <Input {...props} type="email" autoComplete="off" value={form.email} onChange={set('email')} onBlur={blur('email')} placeholder="ten@congty.vn" />}
          </Field>
        )}
        <Field label="Tên hiển thị" required={!creating} hint={creating ? 'Để trống thì dùng phần trước @ của email.' : undefined} error={touched.display_name && errors.display_name}>
          {(props) => <Input {...props} value={form.display_name} onChange={set('display_name')} onBlur={blur('display_name')} maxLength={120} />}
        </Field>
        <Field
          label={creating ? 'Mật khẩu' : 'Mật khẩu mới'}
          required={creating}
          hint={creating ? `Ít nhất ${MIN_PASSWORD} ký tự.` : `Để trống nếu không đổi. Đổi mật khẩu sẽ đăng xuất người này khỏi mọi thiết bị.`}
          error={touched.password && errors.password}
        >
          {(props) => <Input {...props} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} onBlur={blur('password')} />}
        </Field>
        <Field label="Vai trò">
          {(props) => (
            <Select {...props} value={form.role} onChange={set('role')}>
              <option value="user">Thành viên</option>
              <option value="admin">Quản trị viên</option>
            </Select>
          )}
        </Field>
        {!creating && <Checkbox label="Tài khoản đang hoạt động" checked={form.is_active} onChange={set('is_active')} />}
        {serverError && <p role="alert" className="text-sm text-red-700">{serverError}</p>}
      </form>
    </Modal>
  )
}

/** Accounts (administrators only): create, edit, change role, lock and unlock. */
export function UsersSection() {
  const { user: me } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const users = useQuery({ queryKey: ['users'], queryFn: () => userService.getUsers({ limit: 200 }) })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['users'] })

  const patch = useMutation({
    mutationFn: ({ target, changes }) => userService.patchUser(target.id, changes),
    onSuccess: (_, { done }) => { toast.success(done); setConfirm(null); refresh() },
    onError: (error) => { toast.error(error.status === 409 ? 'Không thể khoá hoặc hạ quyền quản trị viên cuối cùng.' : error); setConfirm(null) },
  })

  const items = users.data?.items || []
  return (
    <>
      <PageHeader
        title="Tài khoản"
        description="Ai được đăng nhập và với quyền gì. Chỉ quản trị viên thấy mục này."
        actions={<Button variant="primary" icon="person_add" onClick={() => setEditing('new')}>Thêm tài khoản</Button>}
      />
      <div className="rounded-lg border border-slate-200 bg-white">
        {users.isPending ? <SkeletonList className="p-4" /> : users.isError ? <ErrorState error={users.error} onRetry={() => users.refetch()} /> : !items.length ? (
          <EmptyState icon="group" title="Chưa có tài khoản nào" action={<Button variant="primary" onClick={() => setEditing('new')}>Thêm tài khoản</Button>} />
        ) : (
          <Table label="Danh sách tài khoản">
            <thead><tr><Th>Người dùng</Th><Th>Vai trò</Th><Th>Trạng thái</Th><Th>Tạo ngày</Th><Th className="w-12"><span className="sr-only">Thao tác</span></Th></tr></thead>
            <tbody>
              {items.map((account) => {
                const self = account.id === me?.id
                return (
                  <Tr key={account.id}>
                    <Td>
                      <p className="font-medium text-slate-900">{account.display_name}{self && <span className="ml-1.5 text-sm font-normal text-slate-500">(bạn)</span>}</p>
                      <p className="text-sm text-slate-500">{account.email}</p>
                    </Td>
                    <Td>{account.role === 'admin' ? <Badge tone="info">Quản trị viên</Badge> : <Badge>Thành viên</Badge>}</Td>
                    <Td><StatusDot tone={account.is_active ? 'success' : 'neutral'} label={account.is_active ? 'Hoạt động' : 'Đã khoá'} /></Td>
                    <Td className="text-sm text-slate-600">{formatDate(account.created_at)}</Td>
                    <Td>
                      <Menu
                        label={`Thao tác với ${account.email}`}
                        items={[
                          { label: 'Sửa thông tin', icon: 'edit', onClick: () => setEditing(account) },
                          { label: account.role === 'admin' ? 'Chuyển thành thành viên' : 'Cấp quyền quản trị', icon: 'manage_accounts', disabled: self, hint: self ? 'Không đổi được vai trò của chính bạn' : undefined, onClick: () => patch.mutate({ target: account, changes: { role: account.role === 'admin' ? 'user' : 'admin' }, done: 'Đã đổi vai trò.' }) },
                          account.is_active
                            ? { label: 'Khoá tài khoản', icon: 'lock', danger: true, disabled: self, hint: self ? 'Không khoá được tài khoản của chính bạn' : undefined, onClick: () => setConfirm(account) }
                            : { label: 'Mở khoá', icon: 'lock_open', onClick: () => patch.mutate({ target: account, changes: { is_active: true }, done: `Đã mở khoá ${account.email}.` }) },
                        ]}
                      />
                    </Td>
                  </Tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </div>
      {editing && <UserForm user={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh() }} />}
      <ConfirmDialog
        open={Boolean(confirm)}
        title="Khoá tài khoản?"
        message={confirm && <>{confirm.email} sẽ bị đăng xuất khỏi mọi thiết bị và không đăng nhập được cho tới khi được mở khoá. Dữ liệu của tài khoản vẫn giữ nguyên.</>}
        confirmLabel="Khoá tài khoản"
        danger
        loading={patch.isPending}
        onCancel={() => setConfirm(null)}
        onConfirm={() => patch.mutate({ target: confirm, changes: { is_active: false }, done: `Đã khoá ${confirm.email}.` })}
      />
    </>
  )
}

export default UsersSection
