import React, { useState, useEffect } from 'react'
import { MaterialIcon } from '../../../components/common/MaterialIcon'
import { useAuth } from '../../auth/hooks/useAuth'
import { authService } from '../../auth/services/authService'
import { userService } from '../../users/services/userService'
import { useToast } from '../../../ui'

/**
 * Account Settings & Internal Account Registration / Management Section
 */
export function AccountSettingsSection({ onPasswordChange }) {
  const { user } = useAuth()
  const toast = useToast()
  const isAdmin = user?.role === 'admin'

  // Registration Form States
  const [showRegisterForm, setShowRegisterForm] = useState(false)
  const [newFullName, setNewFullName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newRole, setNewRole] = useState('user')
  const [isRegistering, setIsRegistering] = useState(false)
  const [registerSuccess, setRegisterSuccess] = useState('')
  const [registerError, setRegisterError] = useState('')

  // Users List State (for Admin)
  const [usersList, setUsersList] = useState([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [patchingId, setPatchingId] = useState(null)

  const fetchUsers = async () => {
    if (!isAdmin) return
    setLoadingUsers(true)
    try {
      const data = await userService.getUsers({ limit: 50 })
      setUsersList(data.items || [])
    } catch {}
    finally {
      setLoadingUsers(false)
    }
  }

  useEffect(() => {
    if (isAdmin) {
      fetchUsers()
    }
  }, [isAdmin])

  const handleRegisterNewUser = async (e) => {
    e.preventDefault()
    setRegisterError('')
    setRegisterSuccess('')

    if (!newEmail || !newEmail.trim()) {
      setRegisterError('Vui lòng nhập email cho tài khoản mới.')
      return
    }
    if (!newPassword || newPassword.length < 12) {
      setRegisterError('Quy định bảo mật NestJS: Mật khẩu phải chứa ít nhất 12 ký tự.')
      return
    }

    try {
      setIsRegistering(true)
      const res = await authService.register({
        email: newEmail.trim(),
        password: newPassword,
        full_name: newFullName.trim() || newEmail.split('@')[0],
        role: newRole,
      })

      setRegisterSuccess(`Tạo tài khoản thành công cho: ${res.email || newEmail}!`)
      setNewFullName('')
      setNewEmail('')
      setNewPassword('')
      setNewRole('user')
      fetchUsers()
    } catch (err) {
      setRegisterError(err.message || 'Lỗi khi tạo tài khoản mới.')
    } finally {
      setIsRegistering(false)
    }
  }

  // Edit User Modal State (for Admin & User self-update)
  const [editingUser, setEditingUser] = useState(null)
  const [editDisplayName, setEditDisplayName] = useState('')
  const [editPassword, setEditPassword] = useState('')
  const [editRole, setEditRole] = useState('user')
  const [editIsActive, setEditIsActive] = useState(true)
  const [editLoading, setEditLoading] = useState(false)
  const [editError, setEditError] = useState('')

  const handleOpenEditModal = (u) => {
    setEditingUser(u)
    setEditDisplayName(u.display_name || '')
    setEditPassword('')
    setEditRole(u.role || 'user')
    setEditIsActive(u.is_active ?? true)
    setEditError('')
  }

  const handleSaveEditUser = async (e) => {
    e.preventDefault()
    if (!editingUser) return
    setEditError('')

    if (!editDisplayName.trim()) {
      setEditError('Tên hiển thị không được để trống.')
      return
    }

    if (editPassword && editPassword.length < 12) {
      setEditError('Mật khẩu mới phải có tối thiểu 12 ký tự theo chính sách bảo mật.')
      return
    }

    setEditLoading(true)
    try {
      const payload = {
        display_name: editDisplayName.trim(),
        role: editRole,
        is_active: editIsActive,
      }
      if (editPassword) {
        payload.password = editPassword
      }

      const updated = await userService.patchUser(editingUser.id, payload)
      setUsersList((prev) =>
        prev.map((item) => (item.id === editingUser.id ? { ...item, ...updated } : item))
      )
      setEditingUser(null)
    } catch (err) {
      setEditError(err.message || 'Không thể cập nhật thông tin người dùng.')
    } finally {
      setEditLoading(false)
    }
  }

  const handleToggleActive = async (u) => {
    if (u.id === user?.id) {
      toast.info('Không thể tự khóa tài khoản của chính mình.')
      return
    }
    setPatchingId(u.id)
    try {
      await userService.patchUser(u.id, { is_active: !u.is_active })
      setUsersList((prev) =>
        prev.map((item) => (item.id === u.id ? { ...item, is_active: !item.is_active } : item))
      )
    } catch (err) {
      toast.error(err.message || 'Không thể cập nhật trạng thái người dùng.')
    } finally {
      setPatchingId(null)
    }
  }

  const handleChangeRole = async (u) => {
    if (u.id === user?.id) {
      toast.info('Không thể tự thay đổi vai trò của chính mình.')
      return
    }
    const targetRole = u.role === 'admin' ? 'user' : 'admin'
    setPatchingId(u.id)
    try {
      await userService.patchUser(u.id, { role: targetRole })
      setUsersList((prev) =>
        prev.map((item) => (item.id === u.id ? { ...item, role: targetRole } : item))
      )
    } catch (err) {
      toast.error(err.message || 'Không thể đổi vai trò.')
    } finally {
      setPatchingId(null)
    }
  }

  const handlePasswordModal = () => {
    if (user) {
      handleOpenEditModal(user)
    } else if (onPasswordChange) {
      onPasswordChange()
    }
  }

  const displayName = user?.full_name || user?.name || user?.email?.split('@')[0] || 'Người dùng'
  const displayEmail = user?.email || 'user@vehicletracking.local'
  const displayRole = user?.role === 'admin' ? 'Quản trị viên (Admin)' : 'Thành viên (User)'
  const displayId = user?.id || 'ID-LOCAL'

  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden select-none space-y-4">
      {/* Section Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563eb] flex items-center justify-center">
            <MaterialIcon name="badge" className="text-[18px]" />
          </div>
          <div>
            <h2 className="font-headline-sm text-headline-sm font-semibold text-slate-900">
              Thông tin tài khoản &amp; Quản trị viên
            </h2>
            <p className="font-body-sm text-body-sm text-slate-500">
              Hồ sơ thành viên hiện tại và cấp phát tài khoản nội bộ
            </p>
          </div>
        </div>

        {/* Nút mở rộng form đăng ký tài khoản mới (Chỉ Admin mới có quyền tạo theo BE) */}
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setShowRegisterForm((prev) => !prev)
              setRegisterError('')
              setRegisterSuccess('')
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#2563eb] border border-blue-200 rounded-lg font-label-md text-label-md transition-colors active:scale-95 cursor-pointer"
          >
            <MaterialIcon name={showRegisterForm ? 'expand_less' : 'person_add'} className="text-[18px]" />
            <span>{showRegisterForm ? 'Đóng form' : 'Thêm tài khoản'}</span>
          </button>
        )}
      </div>

      <div className="px-6 pb-6 space-y-5">
        {/* Card: Thông tin tài khoản hiện tại */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200/80">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center overflow-hidden shrink-0 shadow-xs font-bold text-lg">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h3 className="font-headline-sm text-headline-sm font-semibold text-slate-900">
                  {displayName}
                </h3>
                <span
                  className={`px-2 py-0.5 text-xs font-semibold rounded-md border ${
                    user?.role === 'admin'
                      ? 'bg-purple-100 text-purple-700 border-purple-200'
                      : 'bg-blue-100 text-blue-700 border-blue-200'
                  }`}
                >
                  {displayRole}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-slate-500 font-mono text-code-sm">
                {displayEmail}
              </p>
              <p className="text-[11px] text-slate-400 font-mono">
                Mã định danh: {displayId}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePasswordModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg font-label-md text-label-md transition-colors active:scale-95 shadow-xs self-start sm:self-auto shrink-0 cursor-pointer"
          >
            <MaterialIcon name="key" className="text-[16px] text-slate-500" />
            <span>Đổi mật khẩu</span>
          </button>
        </div>

        {/* Khối Form: Đăng ký tài khoản mới */}
        {showRegisterForm && (
          <div className="p-5 bg-white border-2 border-blue-200 rounded-xl shadow-sm space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MaterialIcon name="person_add_alt_1" className="text-blue-600 text-[20px]" />
                <h3 className="font-headline-sm text-headline-sm font-bold text-slate-900">
                  Cấp phát &amp; Tạo tài khoản thành viên mới
                </h3>
              </div>
              <span className="text-xs text-slate-500 font-mono">
                NestJS POST /api/v2/users
              </span>
            </div>

            {registerError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
                <MaterialIcon name="error" className="text-red-600 text-base shrink-0" />
                <span>{registerError}</span>
              </div>
            )}
            {registerSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-sm text-emerald-800">
                <MaterialIcon name="check_circle" className="text-emerald-600 text-base shrink-0" />
                <span>{registerSuccess}</span>
              </div>
            )}

            <form onSubmit={handleRegisterNewUser} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col space-y-1">
                <label className="text-xs font-semibold text-slate-700" htmlFor="reg-fullname">
                  Họ và tên thành viên
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="Ví dụ: Trần Văn B"
                  className="h-9 px-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-xs font-semibold text-slate-700" htmlFor="reg-email">
                  Email đăng nhập (*)
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="h-9 px-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-xs font-semibold text-slate-700" htmlFor="reg-password">
                  Mật khẩu khởi tạo (Ít nhất 12 ký tự) (*)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={12}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 12 ký tự"
                  className="h-9 px-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-xs font-semibold text-slate-700" htmlFor="reg-role">
                  Vai trò phân quyền
                </label>
                <select
                  id="reg-role"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="h-9 px-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100 bg-white"
                >
                  <option value="user">Thành viên nghiệp vụ (User)</option>
                  <option value="admin">Quản trị viên (Admin)</option>
                </select>
              </div>

              <div className="md:col-span-2 pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowRegisterForm(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-600 hover:bg-slate-50 rounded-lg text-sm font-semibold transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563eb] hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors active:scale-95 disabled:opacity-50"
                >
                  <MaterialIcon
                    name={isRegistering ? 'progress_activity' : 'person_add'}
                    className={`text-base ${isRegistering ? 'animate-spin' : ''}`}
                  />
                  <span>{isRegistering ? 'Đang tạo tài khoản...' : 'Xác nhận tạo tài khoản'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Bảng Danh Sách Tài Khoản Người Dùng (Dành riêng cho Admin) */}
        {isAdmin && (
          <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MaterialIcon name="group" className="text-lg text-blue-600" />
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  Danh sách người dùng hệ thống ({usersList.length})
                </h4>
              </div>
              <button
                type="button"
                onClick={fetchUsers}
                disabled={loadingUsers}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
              >
                <MaterialIcon name="refresh" className={`text-xs ${loadingUsers ? 'animate-spin' : ''}`} />
                <span>Tải lại</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3">Tên hiển thị</th>
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Vai trò</th>
                    <th className="py-2.5 px-3">Trạng thái</th>
                    <th className="py-2.5 px-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingUsers && usersList.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-slate-400">
                        <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-1.5" />
                        <span>Đang tải danh sách tài khoản...</span>
                      </td>
                    </tr>
                  ) : usersList.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-6 text-center text-slate-400">
                        Chưa có tài khoản nào khác
                      </td>
                    </tr>
                  ) : (
                    usersList.map((u) => {
                      const isCurrent = u.id === user?.id
                      const isPatching = patchingId === u.id

                      return (
                        <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2.5 px-3 font-semibold text-slate-800">
                            {u.display_name} {isCurrent && '(Bạn)'}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{u.email}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                u.role === 'admin'
                                  ? 'bg-purple-100 text-purple-700'
                                  : 'bg-blue-100 text-blue-700'
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                                u.is_active
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  u.is_active ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              {u.is_active ? 'Hoạt động' : 'Đã khóa'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isPatching}
                                onClick={() => handleOpenEditModal(u)}
                                className="px-2 py-0.5 rounded border border-blue-200 text-blue-700 hover:bg-blue-50 transition-colors inline-flex items-center gap-1 cursor-pointer font-medium"
                                title="Cập nhật tên, mật khẩu, vai trò, trạng thái"
                              >
                                <MaterialIcon name="edit" className="text-xs text-blue-600" />
                                <span>Sửa</span>
                              </button>
                              {!isCurrent && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isPatching}
                                    onClick={() => handleChangeRole(u)}
                                    className="px-2 py-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                                    title={`Chuyển sang ${u.role === 'admin' ? 'user' : 'admin'}`}
                                  >
                                    Đổi vai trò
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isPatching}
                                    onClick={() => handleToggleActive(u)}
                                    className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                                      u.is_active
                                        ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                                        : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                    }`}
                                  >
                                    {u.is_active ? 'Khóa' : 'Mở khóa'}
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal Chỉnh Sửa Người Dùng (Admin & Self) */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs select-none animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-scaleUp">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <MaterialIcon name="manage_accounts" className="text-lg" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Cập nhật tài khoản</h3>
                  <p className="text-[11px] text-slate-500 font-mono">{editingUser.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
              >
                <MaterialIcon name="close" className="text-lg" />
              </button>
            </div>

            <form onSubmit={handleSaveEditUser} className="p-5 space-y-4 text-xs">
              {editError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <MaterialIcon name="error" className="text-sm shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tên hiển thị</label>
                <input
                  type="text"
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  placeholder="Nhập tên hiển thị"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white text-slate-900 text-xs"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mật khẩu mới <span className="text-slate-400 font-normal">(bỏ trống nếu không đổi)</span>
                </label>
                <input
                  type="password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Tối thiểu 12 ký tự theo chuẩn an toàn"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white text-slate-900 text-xs"
                  minLength={12}
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Chỉ nhập khi muốn đặt lại mật khẩu cho người dùng này.
                </p>
              </div>

              {isAdmin && editingUser.id !== user?.id && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Vai trò hệ thống</label>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white text-slate-900 text-xs cursor-pointer font-medium"
                    >
                      <option value="user">Thành viên (User)</option>
                      <option value="admin">Quản trị viên (Admin)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Trạng thái hoạt động</label>
                    <select
                      value={editIsActive ? 'active' : 'inactive'}
                      onChange={(e) => setEditIsActive(e.target.value === 'active')}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white text-slate-900 text-xs cursor-pointer font-medium"
                    >
                      <option value="active">Hoạt động bình thường</option>
                      <option value="inactive">Đã khóa tài khoản</option>
                    </select>
                  </div>
                </>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 font-semibold transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {editLoading ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <MaterialIcon name="save" className="text-sm" />
                  )}
                  <span>Lưu thay đổi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}

export default AccountSettingsSection
