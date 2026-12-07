# Guía Rápida: Publicar Reportes Dentales Online (Gratis y en la Nube)

Esta carpeta (`dental-report-online`) es una copia **100% independiente** de tu sistema local (`dental-report-app`). Tu sistema local no ha sido modificado en absoluto.

---

## Paso 0: Pruébalo hoy mismo en tu computadora (antes de subirlo)
1. Abre el archivo `index.html` dentro de `dental-report-online`.
2. Como todavía no has pegado tus claves de Supabase, arrancará en **Modo Vista Previa Local**.
3. Inicia sesión con la cuenta de prueba de Administrador:
   * **Correo:** `admin@dental.pe`
   * **Contraseña:** `admin123`
4. Entra a la pestaña **6. 👑 Admin**, crea una cuenta de prueba para una doctora, copia el mensaje de WhatsApp, cierra sesión e ingresa con la cuenta de la doctora para ver su color personalizado, su *"Firma de la Doctora"* y sus datos completamente aislados.

---

## Paso 1: Activar la Nube Gratis (Supabase — 5 minutos)
Con esto, **aunque la doctora borre el caché de su tablet o cambie de equipo, nunca perderá un solo paciente**.

1. Entra a [https://supabase.com](https://supabase.com) y crea una cuenta gratuita (puedes entrar con GitHub o Google).
2. Haz clic en **New Project**, ponle nombre (ej. `reportes-dentales`), elige una contraseña de base de datos y crea el proyecto.
3. En el menú izquierdo entra a **SQL Editor** → **New query**:
   * Abre el archivo `supabase_setup.sql` de esta carpeta, copia **todo** su contenido, pégalo en Supabase y presiona **Run**.
4. En el menú izquierdo entra a **Authentication** → **Providers** → **Email**:
   * Desactiva la opción **"Confirm email"** y guarda cambios. *(Esto permite que cuando tú crees una cuenta desde tu Panel Admin, la doctora pueda entrar de inmediato sin esperar correos de verificación).*
5. En el menú izquierdo entra a **Authentication** → **Users** → **Add user** → **Create new user**:
   * Crea **TU propia cuenta de Administrador** con tu correo personal y tu contraseña (marca **Auto Confirm User**).
   * Como eres el **primer usuario** del proyecto, el sistema te asigna automáticamente el rol **👑 Administrador**.
6. En el menú izquierdo entra a **Project Settings** → **API** y copia dos valores:
   * **Project URL** (ej. `https://xxxxxx.supabase.co`)
   * **anon / public key** (texto largo que empieza con `eyJ...`)
7. Abre `config.js` en esta carpeta y pégalos así:
   ```js
   window.DENTAL_ONLINE_CONFIG = {
       APP_NAME: 'Reportes Dentales Online',
       APP_AUTHOR: 'By Carlos Neira Rojas',
       SUPABASE_URL: 'https://TU-PROYECTO.supabase.co',
       SUPABASE_ANON_KEY: 'TU-ANON-KEY-AQUI'
   };
   ```

---

## Paso 2: Publicar el Link Online Gratis (Netlify — 2 minutos)
1. Entra a [https://app.netlify.com/drop](https://app.netlify.com/drop) (crea cuenta gratis si te la pide).
2. Arrastra la carpeta `dental-report-online` completa dentro de la ventana de Netlify.
3. ¡Listo! Netlify te dará un enlace HTTPS (puedes personalizar el nombre en *Site configuration → Change site name*, por ejemplo `reportes-dentales-online.netlify.app`).

---

## Paso 3: Crear cuentas para doctoras y compartir en tablets
1. Entra a tu enlace publicado e inicia sesión con **tu cuenta de Administrador**.
2. Ve a la pestaña **6. 👑 Admin**.
3. Llena los datos de la doctora (Nombre, Trato *Doctora*, Correo, Contraseña temporal con el botón **🎲 Generar**, Clínica, Consultorio y Color).
4. Haz clic en **✅ Crear Cuenta de Usuario**.
5. Presiona **📋 Copiar Mensaje de Acceso para WhatsApp** y envíaselo directo a la doctora.

### Cómo lo instala la doctora en su tablet:
* **En iPad (Safari):** Abre el enlace → toca el botón **Compartir** (cuadrado con flecha hacia arriba) → **"Agregar a pantalla de inicio"**.
* **En Tablet Android (Chrome):** Abre el enlace → toca los **3 puntos (⋮)** → **"Instalar aplicación"** o **"Agregar a pantalla principal"**.

### Control total para ti como Administrador:
* Solo tú puedes crear nuevas cuentas (no existe registro público).
* Puedes **Suspender** o **Reactivar** el acceso de cualquier cuenta en 1 clic desde **6. 👑 Admin**.
* Los pacientes y montos de cada profesional son **100% privados** gracias a la seguridad de fila (RLS) en Supabase.
