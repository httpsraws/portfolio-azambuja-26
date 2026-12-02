import { Project } from '../types';
import data from './projects.json';

/**
 * Project content lives in projects.json — edit it through the admin
 * (npm run dev → http://localhost:3000/admin.html) or by hand.
 */
export const PROJECTS = data.projects as Project[];

/** Projects shown first on the home stack, in this order. */
const HOME_FEATURED_PROJECT_IDS: string[] = data.featured;

export const HOME_PROJECTS: Project[] = [
  ...HOME_FEATURED_PROJECT_IDS.map((id) => PROJECTS.find((project) => project.id === id)!).filter(Boolean),
  ...PROJECTS.filter((project) => !HOME_FEATURED_PROJECT_IDS.includes(project.id)),
];
