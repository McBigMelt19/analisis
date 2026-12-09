// src/services/users.service.js
// Servicio de usuarios - maneja consultas de usuarios en ambos modos

import { getBaseURL, isLocalMode, apiFetch } from './api.config'

/**
 * Obtiene estudiantes por grado.
 * - Modo local: GET /users?role=student&grade_id=X
 * - Modo render: GET /api/auth/usuarios?rol=estudiante (y filtra por grado en frontend)
 */
export const getStudentsByGrade = async (gradeId) => {
    const base = getBaseURL()

    if (isLocalMode()) {
        const response = await fetch(`${base}/users?role=student&grade_id=${gradeId}`)
        if (!response.ok) throw new Error('Error al cargar estudiantes')
        return await response.json()
    }

    // Modo Render
    // Backend endpoint: GET /api/auth/usuarios?rol=estudiante
    // Backend returns: { usuarios: [{ id_usuario, email, rol, persona: { nombre, apellido, estudiante: {...} } }] }
    const response = await apiFetch(`${base}/auth/usuarios?rol=estudiante`)
    if (!response.ok) throw new Error('Error al cargar estudiantes')
    const data = await response.json()
    
    // Adaptar formato y filtrar por grado (solo si el profesor tiene gradeId definido)
    const students = (data.usuarios || [])
        .map(adaptRenderUserToStudent)
        .filter(s => s && (!gradeId || !s.grade_id || s.grade_id == gradeId))
    
    return students
}

/**
 * Obtiene un usuario por ID.
 * - Modo local: GET /users/:id
 * - Modo render: GET /api/auth/usuarios y busca por id
 */
export const getUserById = async (userId) => {
    const base = getBaseURL()

    if (isLocalMode()) {
        const response = await fetch(`${base}/users/${userId}`)
        if (!response.ok) throw new Error('Error al cargar usuario')
        return await response.json()
    }

    // Modo Render - obtener perfil propio o buscar en lista
    // Backend endpoint: GET /api/auth/usuarios
    // Backend returns: { usuarios: [...] }
    const response = await apiFetch(`${base}/auth/usuarios`)
    if (!response.ok) throw new Error('Error al cargar usuario')
    const data = await response.json()
    
    const user = (data.usuarios || []).find(u => (u.id ?? u.id_usuario) == userId)
    if (!user) throw new Error('Usuario no encontrado')
    
    return adaptRenderUserToStudent(user)
}

/**
 * Obtiene todos los profesores.
 * - Modo local: GET /users?role=teacher
 * - Modo render: GET /api/auth/usuarios?rol=profesor
 */
export const getTeachers = async () => {
    const base = getBaseURL()

    if (isLocalMode()) {
        const response = await fetch(`${base}/users?role=teacher`)
        if (!response.ok) throw new Error('Error al cargar profesores')
        return await response.json()
    }

    const response = await apiFetch(`${base}/auth/usuarios?rol=profesor`)
    if (!response.ok) throw new Error('Error al cargar profesores')
    const data = await response.json()

    return (data.usuarios || []).map(adaptRenderUserToStudent)
}

/**
 * Adapta un usuario del backend Render al formato json-server (estudiante/profesor)
 * Backend returns per user: { id_usuario, email, rol, persona: { nombre, apellido, estudiante: {...}, profesor: {...} } }
 */
const adaptRenderUserToStudent = (renderUser) => {
    if (!renderUser) return null

    const persona = renderUser.persona
    const estudiante = renderUser.estudiante || persona?.estudiante
    const profesor = renderUser.profesor || persona?.profesor

    const roleMap = {
        estudiante: 'student',
        profesor: 'teacher',
        representante: 'representative',
        admin: 'admin',
        admin_escuela: 'admin_escuela',
        zona_educativa: 'zona_educativa',
    }

    const userId = renderUser.id ?? renderUser.id_usuario
    const loginIdentifier = renderUser.username || renderUser.email_recuperacion || renderUser.email

    const user = {
        id: userId,
        username: loginIdentifier,
        email: renderUser.email_recuperacion || renderUser.email || renderUser.username,
        role: roleMap[renderUser.rol] || renderUser.rol,
        name: persona ? `${persona.nombre} ${persona.apellido}` : loginIdentifier,
    }

    if (estudiante) {
        user.grade_id = estudiante.matriculas?.[0]?.grado_id || estudiante.id_grado || null
        user.grade_name = estudiante.matriculas?.[0]?.grado?.nombre || null
        user.learning_style =
            estudiante.configuracionIA?.estiloAprendizaje?.nombre ||
            estudiante.estiloAprendizaje?.nombre ||
            'Sin asignar'
        user.estilo_aprendizaje_id = estudiante.configuracionIA?.estilo_aprendizaje_id || null
        user.configuracionIA = estudiante.configuracionIA || null
        user.id_estudiante = estudiante.id ?? estudiante.id_estudiante
    }

    if (profesor) {
        user.id_profesor = profesor.id ?? profesor.id_profesor
        user.grade_id = profesor.grados?.[0]?.id || profesor.id_grado || null
        user.grade_name = profesor.grados?.[0]?.nombre || null
    }

    return user
}
