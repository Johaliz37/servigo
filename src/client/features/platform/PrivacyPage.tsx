import { Link } from 'react-router';

/**
 * Privacidad de la plataforma (fase 15): datos de los formularios de la landing (demo y
 * solicitud de empresa). Cada empresa tiene su propia política en su sitio (D31).
 */
export function Component() {
  return (
    <div className="min-h-svh bg-background">
      <header className="mx-auto flex h-16 max-w-3xl items-center px-4">
        <Link to="/" className="text-lg font-semibold">
          Servigo
        </Link>
      </header>
      <main className="mx-auto max-w-3xl space-y-4 px-4 pb-20 text-sm leading-relaxed">
        <h1 className="text-3xl font-semibold tracking-tight">Política de privacidad de Servigo</h1>
        <p>
          <strong>Responsable:</strong> Roquintech, empresa que ofrece Servigo. Esta política cubre los datos que envías
          en servigo.roquintech.com al pedir un demo o solicitar tu empresa. Los datos de las reservas de cada negocio
          los trata ese negocio, según la política publicada en su sitio.
        </p>
        <h2 className="pt-2 text-lg font-semibold">Qué datos tratamos y para qué</h2>
        <p>
          Nombre del negocio, tu nombre, correo, teléfono, país y ciudad, y lo que nos cuentes en el formulario. Los
          usamos para crear tu demo y darte acceso, para estudiar tu solicitud y contactarte, y para activar tu empresa
          si la contratas. No los vendemos ni los usamos para publicidad de terceros.
        </p>
        <h2 className="pt-2 text-lg font-semibold">Base legal y conservación</h2>
        <p>
          Tu autorización, que das al marcar la casilla del formulario, y la ejecución de las medidas precontractuales
          que pides. Conservamos las solicitudes mientras sean útiles para atenderte y, como máximo, 2 años desde el
          último contacto. Un demo eliminado se borra con todos sus datos.
        </p>
        <h2 className="pt-2 text-lg font-semibold">Encargados</h2>
        <p>
          Alojamos los datos en Supabase (base de datos) y Cloudflare (red y protección contra bots), y enviamos los
          correos con Resend. Solo tratan los datos para prestarnos esos servicios.
        </p>
        <h2 className="pt-2 text-lg font-semibold">Tus derechos</h2>
        <p>
          Puedes conocer, actualizar, rectificar y suprimir tus datos, oponerte a su tratamiento o retirar tu
          autorización escribiendo al correo de contacto de Servigo. Si estás en Colombia, la autoridad es la
          Superintendencia de Industria y Comercio; en España, la Agencia Española de Protección de Datos.
        </p>
        <p className="pt-4">
          <Link to="/" className="underline">
            Volver a Servigo
          </Link>
        </p>
      </main>
    </div>
  );
}
