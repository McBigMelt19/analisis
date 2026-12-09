import React, { useState, useEffect } from 'react'
import {
  CCard, CCardBody, CCardHeader, CCol, CRow, CNav, CNavItem, CNavLink,
  CTabContent, CTabPane, CButton, CForm, CFormInput, CFormSelect,
  CFormTextarea, CTable, CTableHead, CTableRow, CTableHeaderCell,
  CTableBody, CTableDataCell, CBadge, CAlert, CSpinner, CModal,
  CModalHeader, CModalTitle, CModalBody, CModalFooter
} from '@coreui/react'
import { apiFetch, getBaseURL } from '../../../services/api.config'

const API = () => getBaseURL()

// ── Colores por estado ────────────────────────────────────────
const getBadgeColor = (accion) => {
  const map = { INSERT: 'success', UPDATE: 'warning', DELETE: 'danger', LOGIN: 'info', LOGOUT: 'secondary' }
  return map[accion] || 'primary'
}

// ── Hook genérico para fetch ──────────────────────────────────
const useFetch = (endpoint) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = async () => {
    setLoading(true)
    try {
      const res = await apiFetch(`${API()}${endpoint}`)
      const json = await res.json()
      setData(json)
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { refetch() }, [endpoint])
  return { data, loading, error, refetch }
}

// ════════════════════════════════════════════════════════════
// TAB 1: GESTIÓN DE CONTENIDO (TEMAS)
// ════════════════════════════════════════════════════════════
const GestionContenido = () => {
  const { data: gradosData } = useFetch('/grados')
  const [temas, setTemas] = useState([])
  const [gradoFiltro, setGradoFiltro] = useState('')
  const [modal, setModal] = useState(false)
  const [editando, setEditando] = useState(null)
  const [form, setForm] = useState({ grado_id: '', titulo: '', descripcion: '', material_pdf: '' })
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    const q = gradoFiltro ? `?grado_id=${gradoFiltro}` : ''
    apiFetch(`${API()}/zona-educativa/temas${q}`).then(r => r.json()).then(d => setTemas(d.temas || []))
  }, [gradoFiltro])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const method = editando ? 'PUT' : 'POST'
    const url = editando ? `${API()}/zona-educativa/temas/${editando.id}` : `${API()}/zona-educativa/temas`
    const res = await apiFetch(url, { method, body: JSON.stringify(form) })
    const data = await res.json()
    if (res.ok) {
      setMsg({ type: 'success', text: editando ? 'Tema actualizado' : 'Tema creado' })
      setModal(false); setEditando(null); setForm({ grado_id: '', titulo: '', descripcion: '', material_pdf: '' })
      const q = gradoFiltro ? `?grado_id=${gradoFiltro}` : ''
      apiFetch(`${API()}/zona-educativa/temas${q}`).then(r => r.json()).then(d => setTemas(d.temas || []))
    } else setMsg({ type: 'danger', text: data.error || 'Error' })
  }

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este tema?')) return
    const res = await apiFetch(`${API()}/zona-educativa/temas/${id}`, { method: 'DELETE' })
    if (res.ok) setTemas(prev => prev.filter(t => t.id !== id))
  }

  return (
    <div>
      {msg && <CAlert color={msg.type} dismissible onClose={() => setMsg(null)}>{msg.text}</CAlert>}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <CFormSelect style={{ maxWidth: 200 }} value={gradoFiltro} onChange={e => setGradoFiltro(e.target.value)}>
          <option value="">Todos los grados</option>
          {gradosData?.grados?.map(g => <option key={g.id} value={g.id}>{g.nombre}</option>)}
        </CFormSelect>
        <CButton color="primary" onClick={() => { setEditando(null); setForm({ grado_id: '', titulo: '', descripcion: '', material_pdf: '' }); setModal(true) }}>
          + Nuevo Tema
        </CButton>
      </div>

      <CTable responsive hover>
        <CTableHead style={{ background: '#f8f9fa' }}>
          <CTableRow>
            <CTableHeaderCell>Grado</CTableHeaderCell>
            <CTableHeaderCell>Título</CTableHeaderCell>
            <CTableHeaderCell>Descripción</CTableHeaderCell>
            <CTableHeaderCell>Acciones</CTableHeaderCell>
          </CTableRow>
        </CTableHead>
        <CTableBody>
          {temas.length === 0 ? (
            <CTableRow><CTableDataCell colSpan={4} className="text-center text-muted">Sin temas registrados</CTableDataCell></CTableRow>
          ) : temas.map(t => (
            <CTableRow key={t.id}>
              <CTableDataCell><CBadge color="info">{t.grado?.nombre}</CBadge></CTableDataCell>
              <CTableDataCell><strong>{t.titulo}</strong></CTableDataCell>
              <CTableDataCell style={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.descripcion || '—'}</CTableDataCell>
              <CTableDataCell>
                <CButton size="sm" color="warning" className="me-2" onClick={() => { setEditando(t); setForm({ grado_id: t.grado_id, titulo: t.titulo, descripcion: t.descripcion || '', material_pdf: t.material_pdf || '' }); setModal(true) }}>Editar</CButton>
                <CButton size="sm" color="danger" onClick={() => handleDelete(t.id)}>Eliminar</CButton>
              </CTableDataCell>
            </CTableRow>
          ))}
        </CTableBody>
      </CTable>

      <CModal visible={modal} onClose={() => setModal(false)}>
        <CModalHeader><CModalTitle>{editando ? 'Editar Tema' : 'Nuevo Tema'}</CModalTitle></CModalHeader>
        <CModalBody>
          <CForm onSubmit={handleSubmit}>
            <CFormSelect className="mb-3" value={form.grado_id} onChange={e => setForm(p => ({ ...p, grado_id: parseInt(e.target.value) }))} required>
              <option value="">Seleccionar grado...</option>
              {gradosData?.grados?.map(g => <option key={g.id} value={g.id}>{g.nombre}</option>)}
            </CFormSelect>
            <CFormInput className="mb-3" placeholder="Título del tema *" value={form.titulo} onChange={e => setForm(p => ({ ...p, titulo: e.target.value }))} required />
            <CFormTextarea className="mb-3" rows={3} placeholder="Descripción" value={form.descripcion} onChange={e => setForm(p => ({ ...p, descripcion: e.target.value }))} />
            <CFormInput placeholder="URL del material PDF (opcional)" value={form.material_pdf} onChange={e => setForm(p => ({ ...p, material_pdf: e.target.value }))} />
            <CModalFooter className="px-0 pb-0 mt-3">
              <CButton color="secondary" onClick={() => setModal(false)}>Cancelar</CButton>
              <CButton type="submit" color="primary">{editando ? 'Actualizar' : 'Crear Tema'}</CButton>
            </CModalFooter>
          </CForm>
        </CModalBody>
      </CModal>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// TAB 2: GESTIÓN DE ADMINISTRADORES
// ════════════════════════════════════════════════════════════
const GestionAdmins = () => {
  const [admins, setAdmins] = useState([])
  const [profesores, setProfesores] = useState([])
  const { data: escuelasData } = useFetch('/escuelas')
  const [form, setForm] = useState({ usuario_id: '', escuela_id: '' })
  const [msg, setMsg] = useState(null)

  // Estados para Registro de Admin
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({
    nombre: '', apellido: '', email_recuperacion: '', ci: '', telefono: '', escuela_id: ''
  })
  const [formErrors, setFormErrors] = useState({})
  const [createdCredentials, setCreatedCredentials] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchAdmins = () => {
    apiFetch(`${API()}/zona-educativa/admins`).then(r => r.json()).then(d => setAdmins(d.admins || []))
    apiFetch(`${API()}/zona-educativa/profesores`).then(r => r.json()).then(d => setProfesores(d.profesores || []))
  }

  useEffect(() => {
    fetchAdmins()
  }, [])

  const escuelaTieneDirector = Boolean(
    form.escuela_id && admins.some(a => String(a.escuela_id) === String(form.escuela_id))
  )

  // Solo profesores activos de la escuela seleccionada que no sean ya directores
  const profesoresCandidatos = profesores.filter(
    p =>
      (!form.escuela_id || String(p.escuela_id) === String(form.escuela_id)) &&
      p.usuario?.rol === 'profesor'
  )

  const handleAsignar = async (e) => {
    e.preventDefault()
    const res = await apiFetch(`${API()}/zona-educativa/admins`, { method: 'POST', body: JSON.stringify({ usuario_id: parseInt(form.usuario_id), escuela_id: parseInt(form.escuela_id) }) })
    const data = await res.json()
    if (res.ok) {
      setMsg({ type: 'success', text: 'Director de escuela asignado correctamente (único por institución)' })
      fetchAdmins()
      setForm({ usuario_id: '', escuela_id: '' })
    } else setMsg({ type: 'danger', text: data.error || 'Error' })
  }

  const generarPassword = () => Math.floor(100000 + Math.random() * 900000).toString()

  const generarUsername = (nombre, apellido) => {
    const cleanStr = (str) => str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, '')
    const n = cleanStr(nombre.split(' ')[0])
    const a = cleanStr(apellido.split(' ')[0])
    return `${n}.${a}`
  }

  const handleRegisterAdmin = async (e) => {
    e.preventDefault()
    const errors = {}
    if (!formData.nombre.trim()) errors.nombre = 'Requerido'
    if (!formData.apellido.trim()) errors.apellido = 'Requerido'
    if (!formData.email_recuperacion.trim()) errors.email_recuperacion = 'Requerido'
    if (!formData.escuela_id) errors.escuela_id = 'Requerido'

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setIsSubmitting(true)
    setFormErrors({})

    const pUsername = generarUsername(formData.nombre, formData.apellido)
    const pPassword = generarPassword()

    try {
      const res = await apiFetch(`${API()}/zona-educativa/registrar-admin`, {
        method: 'POST',
        body: JSON.stringify({ ...formData, escuela_id: parseInt(formData.escuela_id), username: pUsername, contrasena: pPassword })
      })
      const data = await res.json()

      if (res.ok) {
        setCreatedCredentials({ username: pUsername, password: pPassword, nombreCompleto: `${formData.nombre} ${formData.apellido}` })
        fetchAdmins()
      } else {
        setMsg({ type: 'danger', text: data.error || 'Error al registrar administrador' })
      }
    } catch (err) {
      setMsg({ type: 'danger', text: 'Error de red' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setFormData({ nombre: '', apellido: '', email_recuperacion: '', ci: '', telefono: '', escuela_id: '' })
    setCreatedCredentials(null)
    setFormErrors({})
  }

  const handleRemover = async (id) => {
    if (!window.confirm('¿Remover a este Director? Si era profesor de la institución, volverá al rol de profesor.')) return
    const res = await apiFetch(`${API()}/zona-educativa/admins/${id}`, { method: 'DELETE' })
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
      setMsg({ type: 'info', text: data.message || 'Director removido' })
      fetchAdmins()
    }
  }

  return (
    <div>
      {msg && <CAlert color={msg.type} dismissible onClose={() => setMsg(null)}>{msg.text}</CAlert>}
      <CCard className="mb-4">
        <CCardHeader><strong>Designar Director Único de Escuela (desde Profesor)</strong></CCardHeader>
        <CCardBody>
          <CAlert color="info" className="py-2 mb-3">
            Solo puede haber <strong>1 Director (admin_escuela)</strong> por institución y debe ser un profesor activo de esa escuela.
          </CAlert>
          {escuelaTieneDirector && (
            <CAlert color="warning" className="py-2 mb-3">
              Esta escuela ya tiene un Director asignado. Remuévelo en la tabla inferior antes de asignar otro.
            </CAlert>
          )}
          <CForm onSubmit={handleAsignar}>
            <CRow className="g-2">
              <CCol md={5}>
                <CFormSelect
                  value={form.escuela_id}
                  onChange={e => setForm({ escuela_id: e.target.value, usuario_id: '' })}
                  required
                >
                  <option value="">1. Seleccionar escuela...</option>
                  {escuelasData?.escuelas?.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </CFormSelect>
              </CCol>
              <CCol md={5}>
                <CFormSelect
                  value={form.usuario_id}
                  onChange={e => setForm(p => ({ ...p, usuario_id: e.target.value }))}
                  disabled={!form.escuela_id || escuelaTieneDirector}
                  required
                >
                  <option value="">2. Seleccionar profesor de esa escuela...</option>
                  {profesoresCandidatos.map(p => (
                    <option key={p.usuario_id} value={p.usuario_id}>
                      {p.usuario?.persona?.nombre} {p.usuario?.persona?.apellido} (@{p.usuario?.username})
                    </option>
                  ))}
                </CFormSelect>
              </CCol>
              <CCol md={2}>
                <CButton type="submit" color="success" className="w-100" disabled={escuelaTieneDirector}>
                  Designar
                </CButton>
              </CCol>
            </CRow>
          </CForm>
        </CCardBody>
      </CCard>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="mb-0">Administradores Registrados</h5>
        <CButton color="primary" onClick={() => setShowModal(true)}>+ Registrar Nuevo Administrador</CButton>
      </div>

      <CTable responsive hover>
        <CTableHead style={{ background: '#f8f9fa' }}>
          <CTableRow>
            <CTableHeaderCell>Nombre</CTableHeaderCell>
            <CTableHeaderCell>Username</CTableHeaderCell>
            <CTableHeaderCell>Escuela</CTableHeaderCell>
            <CTableHeaderCell>Acción</CTableHeaderCell>
          </CTableRow>
        </CTableHead>
        <CTableBody>
          {admins.map(a => (
            <CTableRow key={a.id}>
              <CTableDataCell>{a.usuario?.persona?.nombre} {a.usuario?.persona?.apellido}</CTableDataCell>
              <CTableDataCell>@{a.usuario?.username}</CTableDataCell>
              <CTableDataCell>{a.escuela?.nombre}</CTableDataCell>
              <CTableDataCell><CButton size="sm" color="danger" onClick={() => handleRemover(a.id)}>Remover</CButton></CTableDataCell>
            </CTableRow>
          ))}
        </CTableBody>
      </CTable>

      <CModal visible={showModal} onClose={handleCloseModal} size="lg" alignment="center">
        <CModalHeader closeButton style={{ background: '#003893', color: '#FFD100', borderBottom: 'none' }}>
          <CModalTitle style={{ fontWeight: '700' }}>Registrar Administrador de Escuela</CModalTitle>
        </CModalHeader>
        <CModalBody style={{ padding: '24px 28px' }}>
          <CForm id="formAddAdmin" onSubmit={handleRegisterAdmin}>
            <CRow className="mb-3">
              <CCol md={6}>
                <CFormInput
                  label={<>Nombre <span style={{ color: '#CF142B' }}>*</span></>}
                  value={formData.nombre}
                  onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                  invalid={!!formErrors.nombre}
                />
              </CCol>
              <CCol md={6}>
                <CFormInput
                  label={<>Apellido <span style={{ color: '#CF142B' }}>*</span></>}
                  value={formData.apellido}
                  onChange={e => setFormData({ ...formData, apellido: e.target.value })}
                  invalid={!!formErrors.apellido}
                />
              </CCol>
            </CRow>
            <CRow className="mb-3">
              <CCol md={6}>
                <CFormInput
                  label={<>Correo Electrónico <span style={{ color: '#CF142B' }}>*</span></>}
                  type="email"
                  value={formData.email_recuperacion}
                  onChange={e => setFormData({ ...formData, email_recuperacion: e.target.value })}
                  invalid={!!formErrors.email_recuperacion}
                />
              </CCol>
              <CCol md={6}>
                <CFormSelect
                  label={<>Escuela <span style={{ color: '#CF142B' }}>*</span></>}
                  value={formData.escuela_id}
                  onChange={e => setFormData({ ...formData, escuela_id: e.target.value })}
                  invalid={!!formErrors.escuela_id}
                >
                  <option value="">Seleccionar escuela...</option>
                  {escuelasData?.escuelas?.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </CFormSelect>
              </CCol>
            </CRow>
            <CRow className="mb-3">
              <CCol md={6}>
                <CFormInput
                  label="Cédula"
                  value={formData.ci}
                  onChange={e => setFormData({ ...formData, ci: e.target.value })}
                />
              </CCol>
              <CCol md={6}>
                <CFormInput
                  label="Teléfono"
                  value={formData.telefono}
                  onChange={e => setFormData({ ...formData, telefono: e.target.value })}
                />
              </CCol>
            </CRow>

            {createdCredentials && (
              <div
                style={{
                  background: 'linear-gradient(135deg, #155724 0%, #1e7e34 100%)',
                  borderRadius: '12px',
                  padding: '20px 24px',
                  marginTop: '16px',
                }}
              >
                <h5 style={{ color: '#FFD100', fontWeight: '700' }}>✅ Administrador Registrado Exitosamente</h5>
                <p style={{ color: '#fff', fontSize: '0.9rem' }}>Entregue estas credenciales al usuario:</p>
                <CRow>
                  <CCol md={6}>
                    <div style={{ background: 'rgba(255,255,255,0.15)', padding: '10px', borderRadius: '8px' }}>
                      <small style={{ color: '#fff' }}>Usuario</small>
                      <h5 style={{ color: '#FFD100', margin: 0 }}>{createdCredentials.username}</h5>
                    </div>
                  </CCol>
                  <CCol md={6}>
                    <div style={{ background: 'rgba(255,255,255,0.15)', padding: '10px', borderRadius: '8px' }}>
                      <small style={{ color: '#fff' }}>Contraseña Temporal</small>
                      <h5 style={{ color: '#FFD100', margin: 0, letterSpacing: '2px' }}>{createdCredentials.password}</h5>
                    </div>
                  </CCol>
                </CRow>
              </div>
            )}
          </CForm>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={handleCloseModal}>Cerrar</CButton>
          {!createdCredentials && (
            <CButton type="submit" form="formAddAdmin" color="primary" disabled={isSubmitting}>
              {isSubmitting ? <CSpinner size="sm" /> : 'Registrar Administrador'}
            </CButton>
          )}
        </CModalFooter>
      </CModal>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// TAB 3: SOLICITUDES DE PROFESORES (INVITADOS) Y PROFESORES
// ════════════════════════════════════════════════════════════
const SolicitudesProfesores = () => {
  const [invitados, setInvitados] = useState([])
  const { data: escuelasData } = useFetch('/escuelas')
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [assignForm, setAssignForm] = useState({ escuela_id: '', especialidad: '' })

  const fetchInvitados = async () => {
    setLoading(true)
    try {
      const res = await apiFetch(`${API()}/zona-educativa/invitados`)
      const data = await res.json()
      setInvitados(data.usuarios || [])
    } catch (err) {
      setMsg({ type: 'danger', text: 'Error al cargar solicitudes pendientes' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInvitados()
  }, [])

  const openApproveModal = (u) => {
    setSelectedUser(u)
    setAssignForm({
      escuela_id: u.escuela_solicitada_id ? String(u.escuela_solicitada_id) : '',
      especialidad: '',
    })
    setModalOpen(true)
  }

  const handleAprobar = async (e) => {
    e.preventDefault()
    const res = await apiFetch(`${API()}/zona-educativa/asignar-profesor`, {
      method: 'POST',
      body: JSON.stringify({
        usuario_id: selectedUser.id,
        escuela_id: parseInt(assignForm.escuela_id, 10),
        especialidad: assignForm.especialidad || '',
      }),
    })
    const data = await res.json()
    if (res.ok) {
      setMsg({ type: 'success', text: `Profesor @${selectedUser.username} aprobado y asignado a la escuela.` })
      setModalOpen(false)
      fetchInvitados()
    } else {
      setMsg({ type: 'danger', text: data.error || 'Error al aprobar profesor' })
    }
  }

  if (loading) return <div className="text-center p-4"><CSpinner /></div>

  return (
    <div>
      {msg && <CAlert color={msg.type} dismissible onClose={() => setMsg(null)}>{msg.text}</CAlert>}
      <CAlert color="info" className="mb-3">
        Aquí aparecen únicamente los usuarios registrados que solicitaron cuenta de <strong>Profesor</strong>. Al aprobarlos, quedarán activos en la escuela que les asignes.
      </CAlert>

      <CTable responsive hover>
        <CTableHead style={{ background: '#f8f9fa' }}>
          <CTableRow>
            <CTableHeaderCell>Nombre</CTableHeaderCell>
            <CTableHeaderCell>Username</CTableHeaderCell>
            <CTableHeaderCell>Email</CTableHeaderCell>
            <CTableHeaderCell>Escuela Solicitada</CTableHeaderCell>
            <CTableHeaderCell>Acción</CTableHeaderCell>
          </CTableRow>
        </CTableHead>
        <CTableBody>
          {invitados.length === 0 ? (
            <CTableRow>
              <CTableDataCell colSpan={5} className="text-center text-muted py-4">
                No hay solicitudes pendientes de profesores
              </CTableDataCell>
            </CTableRow>
          ) : (
            invitados.map(u => (
              <CTableRow key={u.id}>
                <CTableDataCell>{u.persona?.nombre} {u.persona?.apellido}</CTableDataCell>
                <CTableDataCell><code>@{u.username}</code></CTableDataCell>
                <CTableDataCell>{u.email_recuperacion || '—'}</CTableDataCell>
                <CTableDataCell>{u.escuelaSolicitada?.nombre || <span className="text-muted">Sin especificar</span>}</CTableDataCell>
                <CTableDataCell>
                  <CButton size="sm" color="success" onClick={() => openApproveModal(u)}>
                    Aprobar y Asignar Escuela
                  </CButton>
                </CTableDataCell>
              </CTableRow>
            ))
          )}
        </CTableBody>
      </CTable>

      <CModal visible={modalOpen} onClose={() => setModalOpen(false)}>
        <CModalHeader><CModalTitle>Aprobar Profesor — @{selectedUser?.username}</CModalTitle></CModalHeader>
        <CForm onSubmit={handleAprobar}>
          <CModalBody>
            <div className="mb-3">
              <CFormSelect
                label="Institución a asignar *"
                value={assignForm.escuela_id}
                onChange={e => setAssignForm(p => ({ ...p, escuela_id: e.target.value }))}
                required
              >
                <option value="">Seleccionar escuela...</option>
                {escuelasData?.escuelas?.map(e => (
                  <option key={e.id} value={e.id}>{e.nombre}</option>
                ))}
              </CFormSelect>
            </div>
            <CFormInput
              label="Especialidad (opcional)"
              placeholder="Ej: Historia de Venezuela"
              value={assignForm.especialidad}
              onChange={e => setAssignForm(p => ({ ...p, especialidad: e.target.value }))}
            />
          </CModalBody>
          <CModalFooter>
            <CButton color="secondary" onClick={() => setModalOpen(false)}>Cancelar</CButton>
            <CButton type="submit" color="success">Aprobar Profesor</CButton>
          </CModalFooter>
        </CForm>
      </CModal>
    </div>
  )
}

const GestionProfesoresZona = () => {
  const [profesores, setProfesores] = useState([])
  const { data: escuelasData } = useFetch('/escuelas')
  const [msg, setMsg] = useState(null)
  const [escuelaFiltro, setEscuelaFiltro] = useState('')
  const [invitadosProf, setInvitadosProf] = useState([])
  const [formAsignar, setFormAsignar] = useState({ usuario_id: '', escuela_id: '' })

  const fetchProfesores = () => {
    const q = escuelaFiltro ? `?escuela_id=${escuelaFiltro}` : ''
    apiFetch(`${API()}/zona-educativa/profesores${q}`).then(r => r.json()).then(d => setProfesores(d.profesores || []))
    apiFetch(`${API()}/zona-educativa/invitados`).then(r => r.json()).then(d => setInvitadosProf(d.usuarios || []))
  }

  useEffect(() => {
    fetchProfesores()
  }, [escuelaFiltro])

  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({
    nombre: '', apellido: '', email_recuperacion: '', ci: '', telefono: '', especialidad: '', escuela_id: ''
  })
  const [formErrors, setFormErrors] = useState({})
  const [createdCredentials, setCreatedCredentials] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Dejamos la tabla vacía o con un mensaje si no hay endpoint global de profesores.
  // Para registrar:
  const generarPassword = () => Math.floor(100000 + Math.random() * 900000).toString()

  const generarUsername = (nombre, apellido) => {
    const cleanStr = (str) => str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, '')
    const n = cleanStr(nombre.split(' ')[0])
    const a = cleanStr(apellido.split(' ')[0])
    return `${n}.${a}`
  }

  const handleRegisterProfesor = async (e) => {
    e.preventDefault()
    const errors = {}
    if (!formData.nombre.trim()) errors.nombre = 'Requerido'
    if (!formData.apellido.trim()) errors.apellido = 'Requerido'
    if (!formData.email_recuperacion.trim()) errors.email_recuperacion = 'Requerido'
    if (!formData.escuela_id) errors.escuela_id = 'Requerido'

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setIsSubmitting(true)
    setFormErrors({})

    const pUsername = generarUsername(formData.nombre, formData.apellido)
    const pPassword = generarPassword()

    try {
      const res = await apiFetch(`${API()}/zona-educativa/registrar-profesor`, {
        method: 'POST',
        body: JSON.stringify({ ...formData, escuela_id: parseInt(formData.escuela_id), username: pUsername, contrasena: pPassword })
      })
      const data = await res.json()

      if (res.ok) {
        setCreatedCredentials({ username: pUsername, password: pPassword, nombreCompleto: `${formData.nombre} ${formData.apellido}` })
        fetchProfesores()
      } else {
        setMsg({ type: 'danger', text: data.error || 'Error al registrar profesor' })
      }
    } catch (err) {
      setMsg({ type: 'danger', text: 'Error de red' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setFormData({ nombre: '', apellido: '', email_recuperacion: '', ci: '', telefono: '', especialidad: '', escuela_id: '' })
    setCreatedCredentials(null)
    setFormErrors({})
  }

  const handleAsignarProfesor = async (e) => {
    e.preventDefault()
    const res = await apiFetch(`${API()}/zona-educativa/asignar-profesor`, {
      method: 'POST',
      body: JSON.stringify({ usuario_id: parseInt(formAsignar.usuario_id), escuela_id: parseInt(formAsignar.escuela_id) })
    })
    const data = await res.json()
    if (res.ok) {
      setMsg({ type: 'success', text: 'Profesor asignado correctamente a la escuela' })
      setFormAsignar({ usuario_id: '', escuela_id: '' })
      fetchProfesores()
    } else setMsg({ type: 'danger', text: data.error || 'Error' })
  }

  return (
    <div>
      {msg && <CAlert color={msg.type} dismissible onClose={() => setMsg(null)}>{msg.text}</CAlert>}

      <CCard className="mb-4">
        <CCardHeader><strong>Asignar Nuevo Profesor a Escuela</strong></CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleAsignarProfesor}>
            <CRow>
              <CCol md={5}>
                <CFormSelect value={formAsignar.usuario_id} onChange={e => setFormAsignar(p => ({ ...p, usuario_id: e.target.value }))} required>
                  <option value="">Seleccionar invitado profesor...</option>
                  {invitadosProf.map(u => <option key={u.id} value={u.id}>{u.persona?.nombre} {u.persona?.apellido} (@{u.username})</option>)}
                </CFormSelect>
              </CCol>
              <CCol md={5}>
                <CFormSelect value={formAsignar.escuela_id} onChange={e => setFormAsignar(p => ({ ...p, escuela_id: e.target.value }))} required>
                  <option value="">Seleccionar escuela...</option>
                  {escuelasData?.escuelas?.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </CFormSelect>
              </CCol>
              <CCol md={2}><CButton type="submit" color="success" className="w-100">Asignar</CButton></CCol>
            </CRow>
          </CForm>
        </CCardBody>
      </CCard>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="d-flex align-items-center gap-3">
          <h5 className="mb-0">Profesores Registrados ({profesores.length})</h5>
          <CFormSelect style={{ maxWidth: 240 }} value={escuelaFiltro} onChange={e => setEscuelaFiltro(e.target.value)}>
            <option value="">Todas las escuelas</option>
            {escuelasData?.escuelas?.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </CFormSelect>
        </div>
        <CButton color="primary" onClick={() => setShowModal(true)}>+ Registrar Nuevo Profesor</CButton>
      </div>

      <CTable responsive hover className="mb-4">
        <CTableHead style={{ background: '#f8f9fa' }}>
          <CTableRow>
            <CTableHeaderCell>Nombre</CTableHeaderCell>
            <CTableHeaderCell>Username</CTableHeaderCell>
            <CTableHeaderCell>Escuela</CTableHeaderCell>
            <CTableHeaderCell>Especialidad</CTableHeaderCell>
            <CTableHeaderCell>Rol Actual</CTableHeaderCell>
          </CTableRow>
        </CTableHead>
        <CTableBody>
          {profesores.length === 0 ? (
            <CTableRow><CTableDataCell colSpan={5} className="text-center text-muted">Sin profesores registrados</CTableDataCell></CTableRow>
          ) : profesores.map(p => (
            <CTableRow key={p.id}>
              <CTableDataCell>{p.usuario?.persona?.nombre} {p.usuario?.persona?.apellido}</CTableDataCell>
              <CTableDataCell><code>@{p.usuario?.username}</code></CTableDataCell>
              <CTableDataCell>{p.escuela?.nombre || '—'}</CTableDataCell>
              <CTableDataCell>{p.especialidad || '—'}</CTableDataCell>
              <CTableDataCell>
                <CBadge color={p.usuario?.rol === 'admin_escuela' ? 'warning' : 'primary'}>
                  {p.usuario?.rol === 'admin_escuela' ? 'Director (admin_escuela)' : 'Profesor'}
                </CBadge>
              </CTableDataCell>
            </CTableRow>
          ))}
        </CTableBody>
      </CTable>

      <CModal visible={showModal} onClose={handleCloseModal} size="lg" alignment="center">
        <CModalHeader closeButton style={{ background: '#003893', color: '#FFD100', borderBottom: 'none' }}>
          <CModalTitle style={{ fontWeight: '700' }}>Registrar Profesor</CModalTitle>
        </CModalHeader>
        <CModalBody style={{ padding: '24px 28px' }}>
          <CForm id="formAddProfesor" onSubmit={handleRegisterProfesor}>
            <CRow className="mb-3">
              <CCol md={6}>
                <CFormInput
                  label={<>Nombre <span style={{ color: '#CF142B' }}>*</span></>}
                  value={formData.nombre}
                  onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                  invalid={!!formErrors.nombre}
                />
              </CCol>
              <CCol md={6}>
                <CFormInput
                  label={<>Apellido <span style={{ color: '#CF142B' }}>*</span></>}
                  value={formData.apellido}
                  onChange={e => setFormData({ ...formData, apellido: e.target.value })}
                  invalid={!!formErrors.apellido}
                />
              </CCol>
            </CRow>
            <CRow className="mb-3">
              <CCol md={6}>
                <CFormInput
                  label={<>Correo Electrónico <span style={{ color: '#CF142B' }}>*</span></>}
                  type="email"
                  value={formData.email_recuperacion}
                  onChange={e => setFormData({ ...formData, email_recuperacion: e.target.value })}
                  invalid={!!formErrors.email_recuperacion}
                />
              </CCol>
              <CCol md={6}>
                <CFormSelect
                  label={<>Escuela <span style={{ color: '#CF142B' }}>*</span></>}
                  value={formData.escuela_id}
                  onChange={e => setFormData({ ...formData, escuela_id: e.target.value })}
                  invalid={!!formErrors.escuela_id}
                >
                  <option value="">Seleccionar escuela...</option>
                  {escuelasData?.escuelas?.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </CFormSelect>
              </CCol>
            </CRow>
            <CRow className="mb-3">
              <CCol md={4}>
                <CFormInput
                  label="Cédula"
                  value={formData.ci}
                  onChange={e => setFormData({ ...formData, ci: e.target.value })}
                />
              </CCol>
              <CCol md={4}>
                <CFormInput
                  label="Teléfono"
                  value={formData.telefono}
                  onChange={e => setFormData({ ...formData, telefono: e.target.value })}
                />
              </CCol>
              <CCol md={4}>
                <CFormInput
                  label="Especialidad"
                  value={formData.especialidad}
                  onChange={e => setFormData({ ...formData, especialidad: e.target.value })}
                />
              </CCol>
            </CRow>

            {createdCredentials && (
              <div
                style={{
                  background: 'linear-gradient(135deg, #155724 0%, #1e7e34 100%)',
                  borderRadius: '12px',
                  padding: '20px 24px',
                  marginTop: '16px',
                }}
              >
                <h5 style={{ color: '#FFD100', fontWeight: '700' }}>✅ Profesor Registrado Exitosamente</h5>
                <p style={{ color: '#fff', fontSize: '0.9rem' }}>Entregue estas credenciales al profesor:</p>
                <CRow>
                  <CCol md={6}>
                    <div style={{ background: 'rgba(255,255,255,0.15)', padding: '10px', borderRadius: '8px' }}>
                      <small style={{ color: '#fff' }}>Usuario</small>
                      <h5 style={{ color: '#FFD100', margin: 0 }}>{createdCredentials.username}</h5>
                    </div>
                  </CCol>
                  <CCol md={6}>
                    <div style={{ background: 'rgba(255,255,255,0.15)', padding: '10px', borderRadius: '8px' }}>
                      <small style={{ color: '#fff' }}>Contraseña Temporal</small>
                      <h5 style={{ color: '#FFD100', margin: 0, letterSpacing: '2px' }}>{createdCredentials.password}</h5>
                    </div>
                  </CCol>
                </CRow>
              </div>
            )}
          </CForm>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={handleCloseModal}>Cerrar</CButton>
          {!createdCredentials && (
            <CButton type="submit" form="formAddProfesor" color="primary" disabled={isSubmitting}>
              {isSubmitting ? <CSpinner size="sm" /> : 'Registrar Profesor'}
            </CButton>
          )}
        </CModalFooter>
      </CModal>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// TAB 4: AUDITORÍA GENERAL
// ════════════════════════════════════════════════════════════
const AuditoriaGeneral = () => {
  const [logs, setLogs] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [filtros, setFiltros] = useState({ tabla: '', accion: '', desde: '', hasta: '' })
  const [loading, setLoading] = useState(false)

  const cargarLogs = async () => {
    setLoading(true)
    const params = new URLSearchParams({ page, limit: 30, ...Object.fromEntries(Object.entries(filtros).filter(([, v]) => v)) })
    const res = await apiFetch(`${API()}/zona-educativa/auditoria?${params}`)
    const data = await res.json()
    setLogs(data.logs || [])
    setTotal(data.total || 0)
    setLoading(false)
  }

  useEffect(() => { cargarLogs() }, [page])

  return (
    <div>
      <CCard className="mb-3">
        <CCardBody>
          <CRow className="g-2">
            <CCol md={3}><CFormInput placeholder="Tabla (ej: temas)" value={filtros.tabla} onChange={e => setFiltros(p => ({ ...p, tabla: e.target.value }))} /></CCol>
            <CCol md={2}>
              <CFormSelect value={filtros.accion} onChange={e => setFiltros(p => ({ ...p, accion: e.target.value }))}>
                <option value="">Todas las acciones</option>
                {['INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'].map(a => <option key={a}>{a}</option>)}
              </CFormSelect>
            </CCol>
            <CCol md={2}><CFormInput type="date" value={filtros.desde} onChange={e => setFiltros(p => ({ ...p, desde: e.target.value }))} /></CCol>
            <CCol md={2}><CFormInput type="date" value={filtros.hasta} onChange={e => setFiltros(p => ({ ...p, hasta: e.target.value }))} /></CCol>
            <CCol md={2}><CButton color="primary" className="w-100" onClick={() => { setPage(1); cargarLogs() }}>Filtrar</CButton></CCol>
          </CRow>
        </CCardBody>
      </CCard>

      <small className="text-muted d-block mb-2">Total: {total} registros</small>
      {loading ? <div className="text-center p-4"><CSpinner /></div> : (
        <CTable responsive hover small>
          <CTableHead style={{ background: '#f8f9fa' }}>
            <CTableRow>
              <CTableHeaderCell>Fecha</CTableHeaderCell>
              <CTableHeaderCell>Usuario</CTableHeaderCell>
              <CTableHeaderCell>Acción</CTableHeaderCell>
              <CTableHeaderCell>Tabla</CTableHeaderCell>
              <CTableHeaderCell>Reg. ID</CTableHeaderCell>
              <CTableHeaderCell>Datos Anteriores</CTableHeaderCell>
              <CTableHeaderCell>Datos Nuevos</CTableHeaderCell>
            </CTableRow>
          </CTableHead>
          <CTableBody>
            {logs.map(log => (
              <CTableRow key={log.id}>
                <CTableDataCell style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>{new Date(log.created_at).toLocaleString('es-VE')}</CTableDataCell>
                <CTableDataCell style={{ fontSize: '0.85rem' }}>{log.usuario?.persona?.nombre || '—'} <small className="text-muted">(@{log.usuario?.username})</small></CTableDataCell>
                <CTableDataCell><CBadge color={getBadgeColor(log.accion)}>{log.accion}</CBadge></CTableDataCell>
                <CTableDataCell><code style={{ fontSize: '0.8rem' }}>{log.tabla}</code></CTableDataCell>
                <CTableDataCell>{log.registro_id || '—'}</CTableDataCell>
                <CTableDataCell><small style={{ color: '#c00', fontSize: '0.75rem' }}>{log.datos_anteriores ? JSON.stringify(log.datos_anteriores).slice(0, 80) + '...' : '—'}</small></CTableDataCell>
                <CTableDataCell><small style={{ color: '#050', fontSize: '0.75rem' }}>{log.datos_nuevos ? JSON.stringify(log.datos_nuevos).slice(0, 80) + '...' : '—'}</small></CTableDataCell>
              </CTableRow>
            ))}
          </CTableBody>
        </CTable>
      )}
      <div className="d-flex gap-2 mt-2">
        <CButton size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Anterior</CButton>
        <CButton size="sm" onClick={() => setPage(p => p + 1)}>Siguiente →</CButton>
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// TAB 4: DESEMPEÑO
// ════════════════════════════════════════════════════════════
const DesempenoGlobal = () => {
  const [escuelas, setEscuelas] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch(`${API()}/zona-educativa/desempeno/escuelas`)
      .then(r => r.json()).then(d => { setEscuelas(d.escuelas || []); setLoading(false) })
  }, [])

  if (loading) return <div className="text-center p-4"><CSpinner /></div>

  return (
    <div>
      <CTable responsive hover>
        <CTableHead style={{ background: '#f8f9fa' }}>
          <CTableRow>
            <CTableHeaderCell>#</CTableHeaderCell>
            <CTableHeaderCell>Escuela</CTableHeaderCell>
            <CTableHeaderCell>Estudiantes</CTableHeaderCell>
            <CTableHeaderCell>Total Entregas</CTableHeaderCell>
            <CTableHeaderCell>Promedio General</CTableHeaderCell>
          </CTableRow>
        </CTableHead>
        <CTableBody>
          {escuelas.map((e, i) => (
            <CTableRow key={e.escuela_id}>
              <CTableDataCell>{i + 1}</CTableDataCell>
              <CTableDataCell><strong>{e.nombre}</strong></CTableDataCell>
              <CTableDataCell>{e.total_estudiantes}</CTableDataCell>
              <CTableDataCell>{e.total_entregas}</CTableDataCell>
              <CTableDataCell>
                <CBadge color={e.promedio >= 14 ? 'success' : e.promedio >= 10 ? 'warning' : 'danger'} style={{ fontSize: '0.9rem' }}>
                  {e.promedio ?? 'Sin datos'}
                </CBadge>
              </CTableDataCell>
            </CTableRow>
          ))}
        </CTableBody>
      </CTable>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// COMPONENTE PRINCIPAL
// ════════════════════════════════════════════════════════════
const ZonaEducativaDashboard = () => {
  const [activeTab, setActiveTab] = useState(0)

  const tabs = [
    { label: '📚 Currículo', component: <GestionContenido /> },
    { label: '📩 Solicitudes Profesores', component: <SolicitudesProfesores /> },
    { label: '🏫 Directores', component: <GestionAdmins /> },
    { label: '👨‍🏫 Profesores', component: <GestionProfesoresZona /> },
    { label: '🔍 Auditoría General', component: <AuditoriaGeneral /> },
    { label: '📊 Desempeño Escuelas', component: <DesempenoGlobal /> },
  ]

  return (
    <div>
      <div style={{ background: 'linear-gradient(135deg, #003893, #002766)', color: '#FFD100', padding: '20px 24px', borderRadius: '12px', marginBottom: '24px' }}>
        <h2 style={{ margin: 0, fontWeight: 700 }}>🏛️ Zona Educativa</h2>
        <p style={{ margin: '4px 0 0', opacity: 0.8, fontSize: '0.9rem' }}>Gestión curricular y supervisión institucional</p>
      </div>

      <CCard>
        <CCardHeader style={{ padding: 0, borderBottom: '2px solid #dee2e6' }}>
          <CNav variant="tabs">
            {tabs.map((t, i) => (
              <CNavItem key={i}>
                <CNavLink
                  active={activeTab === i}
                  onClick={() => setActiveTab(i)}
                  style={{ cursor: 'pointer', fontWeight: activeTab === i ? 700 : 400 }}
                >
                  {t.label}
                </CNavLink>
              </CNavItem>
            ))}
          </CNav>
        </CCardHeader>
        <CCardBody>
          <CTabContent>
            {tabs.map((t, i) => (
              <CTabPane key={i} visible={activeTab === i}>
                {activeTab === i && t.component}
              </CTabPane>
            ))}
          </CTabContent>
        </CCardBody>
      </CCard>
    </div>
  )
}

export default ZonaEducativaDashboard
