import {
	createSSRApp
} from "vue";
import App from "./App.vue";
import { initFonts } from "./utils/fonts.js";
export function createApp() {
	initFonts();
	const app = createSSRApp(App);
	return {
		app,
	};
}
