/**
 * store/projectStore.js
 * State for projects and chats lists.
 *
 * State:
 *   projects   - array of tenant projects
 *   chats      - map { projectId: [chats] }
 *   loading    - fetch in progress
 *
 * Actions:
 *   fetchProjects()          - GET /projects
 *   createProject(data)      - POST /projects
 *   updateProject(id, data)  - PUT /projects/:id
 *   deleteProject(id)        - DELETE /projects/:id
 *   fetchChats(projectId)    - GET /projects/:id/chats
 *   createChat(projectId)    - POST /projects/:id/chats
 *   deleteChat(projectId,id) - DELETE /projects/:id/chats/:id
 */
import { create } from "zustand";
import api from "../lib/api";

const useProjectStore = create((set, get) => ({
  projects: [],
  chats:    {},
  loading:  false,

  fetchProjects: async () => {
    set({ loading: true });
    try {
      const res = await api.get("/projects");
      set({ projects: res.data.data || [] });
    } finally {
      set({ loading: false });
    }
  },

  createProject: async (data) => {
    const res = await api.post("/projects", data);
    const project = res.data.data;
    set((s) => ({ projects: [project, ...s.projects] }));
    return project;
  },

  updateProject: async (id, data) => {
    const res = await api.put(`/projects/${id}`, data);
    const updated = res.data.data;
    set((s) => ({
      projects: s.projects.map((p) => (p.id === id ? updated : p)),
    }));
    return updated;
  },

  deleteProject: async (id) => {
    await api.delete(`/projects/${id}`);
    set((s) => ({
      projects: s.projects.filter((p) => p.id !== id),
      chats: Object.fromEntries(
        Object.entries(s.chats).filter(([k]) => k !== String(id))
      ),
    }));
  },

  fetchChats: async (projectId) => {
    const res = await api.get(`/projects/${projectId}/chats`);
    const list = res.data.data || [];
    set((s) => ({ chats: { ...s.chats, [projectId]: list } }));
    return list;
  },

  createChat: async (projectId, title = "New Chat") => {
    const res = await api.post(`/projects/${projectId}/chats`, { title });
    const chat = res.data.data;
    set((s) => ({
      chats: {
        ...s.chats,
        [projectId]: [chat, ...(s.chats[projectId] || [])],
      },
    }));
    return chat;
  },

  deleteChat: async (projectId, chatId) => {
    await api.delete(`/projects/${projectId}/chats/${chatId}`);
    set((s) => ({
      chats: {
        ...s.chats,
        [projectId]: (s.chats[projectId] || []).filter((c) => c.id !== chatId),
      },
    }));
  },
}));

export default useProjectStore;
