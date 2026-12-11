import appVersion from "./content/app-version.json";

/** The markdown-flow release this site describes, synced from the app's package.json. */
export const APP_VERSION: string = appVersion.version;
export const APP_VERSION_LABEL = `v${APP_VERSION}`;
