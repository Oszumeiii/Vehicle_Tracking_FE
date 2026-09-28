import Icon from './Icon.jsx'

function Sidebar({ licensePlate, onLicensePlateChange }) {
  return (
    <aside className="sidebar plate-sidebar">
      <a className="brand" href="#workspace" aria-label="FrameLab trang chủ">
        <span className="brand-mark"><span /><span /><span /><span /></span>
        <span>frame<span className="brand-light">lab</span><small>VIDEO INTELLIGENCE</small></span>
      </a>
      <div className="plate-search">
        <div className="plate-search-heading"><span className="plate-search-icon"><Icon name="search" size={16} /></span><div><strong>Tìm biển số</strong><small>License plate search</small></div></div>
        <label htmlFor="license-plate">Biển số xe</label>
        <input autoComplete="off" id="license-plate" maxLength={16} onChange={(event) => onLicensePlateChange(event.target.value.toUpperCase())} placeholder="VD: 51A-123.45" value={licensePlate} />
        <span className="plate-search-hint">Nhập biển số cần tìm trong video</span>
      </div>
      <div className="sidebar-note"><span className="sidebar-note-dot" /><span>Hệ thống sẵn sàng</span></div>
      <div className="sidebar-version">FRAME EXTRACTION <span>v1.0</span></div>
    </aside>
  )
}

export default Sidebar