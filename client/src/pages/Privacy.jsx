import { useState } from 'react';
import { Link } from 'react-router-dom';
import { STORAGE_KEYS } from '../constants.js';
import { api } from '../services/api.js';
import { getSessionId, storage } from '../services/storage.js';

export default function Privacy() {
  const [state, setState] = useState({ step: 'idle', message: '' });

  async function remove() {
    setState({ step: 'busy', message: '' });
    try {
      const id = getSessionId(STORAGE_KEYS.session);
      const { deleted } = await api.deleteProgress(id);
      storage.remove(STORAGE_KEYS.session);
      setState({
        step: 'done',
        message: `Listo: eliminamos tu progreso (${deleted} ${deleted === 1 ? 'curso' : 'cursos'}). Se generará un identificador nuevo la próxima vez.`,
      });
    } catch (e) {
      setState({ step: 'error', message: e.message });
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-5xl font-bold text-midnight">Tu privacidad</h1>
      <div className="mt-6 space-y-5 text-lg leading-relaxed">
        <p>
          SEED es para todas las edades, así que cuidamos mucho los datos. <strong>No hay cuentas ni registro</strong> y no te pedimos
          nombre, correo, teléfono, fotos ni fecha de nacimiento.
        </p>
        <p>
          Para recordar por dónde vas, tu navegador crea un <strong>identificador anónimo</strong> (un código al azar) que se guarda en este
          dispositivo. Con ese código guardamos qué diapositivas completaste en cada curso. También recordamos el grupo de edad que
          elegiste.
        </p>
        <p>
          Por eso, <strong>tu progreso queda asociado a este navegador y no se sincroniza entre dispositivos</strong>: si cambiás de
          computadora, de teléfono o borrás los datos del navegador, empezarás de cero.
        </p>
        <p>
          No guardamos tus respuestas ni textos personales. No hay publicidad, rastreo ni analítica de terceros, y tampoco chats, foros ni
          perfiles.
        </p>
      </div>
      <section className="card mt-8 p-6" aria-labelledby="del">
        <h2 id="del" className="text-2xl font-semibold text-midnight">
          Eliminar mi progreso
        </h2>
        <p className="mt-2 text-ink/85">
          Esto borra de nuestra base de datos todo el progreso asociado a este navegador. No se puede deshacer.
        </p>
        {state.step === 'idle' && (
          <button type="button" className="btn btn-primary mt-4" onClick={() => setState({ step: 'confirm', message: '' })}>
            Eliminar mi progreso
          </button>
        )}
        {state.step === 'confirm' && (
          <div className="mt-4 flex flex-wrap items-center gap-3" role="alertdialog" aria-label="Confirmar eliminación">
            <span className="font-bold text-berry">¿Seguro? Se perderá todo tu progreso.</span>
            <button type="button" className="btn btn-primary" onClick={remove}>
              Sí, eliminar
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setState({ step: 'idle', message: '' })}>
              Cancelar
            </button>
          </div>
        )}
        {state.step === 'busy' && (
          <p role="status" className="mt-4 font-semibold">
            Eliminando…
          </p>
        )}
        {(state.step === 'done' || state.step === 'error') && (
          <p
            role={state.step === 'error' ? 'alert' : 'status'}
            className={`mt-4 font-semibold ${state.step === 'error' ? 'text-berry' : 'text-midnight'}`}
          >
            {state.message}
          </p>
        )}
      </section>
      <p className="mt-8">
        <Link to="/aprender" className="btn btn-light">
          Volver a aprender
        </Link>
      </p>
    </div>
  );
}
