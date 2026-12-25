export const nuevo = <K extends keyof HTMLElementTagNameMap>(t: K, clase = '', texto = '') => { const x = document.createElement(t); x.className = clase; x.textContent = texto; return x; };
