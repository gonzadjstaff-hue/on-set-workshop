export const GA_MEASUREMENT_ID = 'G-9927WXXYLT';
export const META_PIXEL_ID = '';

const PUBLIC_HOSTS = ['on-set-workshop.web.app', 'on-set-workshop.firebaseapp.com'];

export const metaPixelEnabled = (id: string = META_PIXEL_ID): boolean => /^\d{10,20}$/.test(id);

export function isTrackedPage({ hostname, pathname }: Pick<Location, 'hostname' | 'pathname'>): boolean {
  return PUBLIC_HOSTS.includes(hostname) && !/^\/(admin|retomar)(\/|$)/.test(pathname);
}
