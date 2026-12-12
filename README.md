# CAAS UI
> Pure Vue3 (JS) frontend for CAAS


> [!NOTE]
> This is the UI only.<br>
> The backend can be found [HERE](https://github.com/mass1ve-err0r/caas)


## Setup

Requires Node.js 20.19+ or 22.12+ (Vite 7).

In the project root, run:
```sh
npm install
```

## Running

```sh
CAAS_BACKEND=http://127.0.0.1:8080 npm run dev
```

The browser communicates only with the Vite origin. Vite proxies `/admin` to CAAS.
Use plain HTTP only for local development.
