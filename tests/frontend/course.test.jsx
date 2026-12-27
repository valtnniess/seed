import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../../client/src/App.jsx';
import { AgeProvider } from '../../client/src/hooks/useAgeGroup.jsx';
import { storage } from '../../client/src/services/storage.js';
import { mockApi } from './fixtures.js';

const renderCourse = () =>
  render(
    <MemoryRouter initialEntries={['/curso/a-donde-va-nuestra-basura']}>
      <AgeProvider>
        <App />
      </AgeProvider>
    </MemoryRouter>,
  );
const next = () => screen.getByRole('button', { name: /Siguiente|Terminar curso|Guardando/ });

describe('curso con diapositivas', () => {
  it('muestra una diapositiva a la vez, con numeración, progreso y navegación', async () => {
    storage.set('seed.ageGroup', 'semillitas');
    mockApi();
    renderCourse();
    expect(await screen.findByRole('heading', { level: 2, name: 'Título 1' })).toBeInTheDocument();
    expect(screen.getByText('Diapositiva 1 de 9')).toBeInTheDocument();
    expect(screen.queryByText('Título 2')).toBeNull();
    expect(screen.getByRole('progressbar', { name: 'Progreso del curso' })).toHaveAttribute('aria-valuenow', '1');
    expect(screen.getByRole('button', { name: '← Anterior' })).toBeDisabled();
    await userEvent.click(next());
    expect(await screen.findByRole('heading', { level: 2, name: 'Título 2' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '← Anterior' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Título 1' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Volver a ECOLOCAL/ })).toBeInTheDocument();
  });

  it('retoma donde la persona quedó', async () => {
    storage.set('seed.ageGroup', 'semillitas');
    mockApi({ progress: [{ courseId: 1, completedSlides: [1, 2, 3, 4], completed: false }] });
    renderCourse();
    expect(await screen.findByRole('heading', { level: 2, name: 'Título 5' })).toBeInTheDocument();
  });

  it('las actividades se validan con el servidor y muestran retroalimentación educativa', async () => {
    storage.set('seed.ageGroup', 'semillitas');
    const { calls } = mockApi({ progress: [{ courseId: 1, completedSlides: [1, 2, 3, 4, 5, 6], completed: false }] });
    renderCourse();
    await screen.findByRole('heading', { level: 2, name: 'Título 7' });
    await userEvent.click(screen.getByLabelText('Tirarla al río'));
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(await screen.findByText(/Casi: piensa en el abono/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Intentar de nuevo' }));
    await userEvent.click(screen.getByLabelText('Hacer abono'));
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(await screen.findByText('El abono ayuda a las plantas.')).toBeInTheDocument();
    expect(calls.filter((c) => c.url === '/api/activities/complete')).toHaveLength(2);
  });

  it('recorre los nueve pasos, guarda cada uno y recién entonces muestra la animación', async () => {
    storage.set('seed.ageGroup', 'semillitas');
    const { calls, state } = mockApi();
    renderCourse();
    await screen.findByRole('heading', { level: 2, name: 'Título 1' });
    for (let i = 1; i <= 8; i++) {
      await userEvent.click(next());
      await screen.findByRole('heading', { level: 2, name: `Título ${i + 1}` });
    }
    expect(screen.queryByText('¡Una nueva semillita ha sido sembrada!')).toBeNull();
    expect(screen.getByText('Video breve')).toBeInTheDocument();
    expect(screen.getByText(/Enlace pendiente de revisión/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Terminar curso' }));
    expect(await screen.findByText('¡Una nueva semillita ha sido sembrada!')).toBeInTheDocument();
    const posts = calls.filter((c) => c.method === 'POST' && c.url === '/api/progress').map((c) => c.body.slidePosition);
    expect(posts).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(calls.some((c) => c.method === 'PATCH' && c.body.action === 'complete')).toBe(true);
    expect(state.progress[0].completed).toBe(true);
  });

  it('si el servidor no guarda el avance, no avanza ni marca el curso como terminado', async () => {
    storage.set('seed.ageGroup', 'semillitas');
    mockApi({ failMark: true });
    renderCourse();
    await screen.findByRole('heading', { level: 2, name: 'Título 1' });
    await userEvent.click(next());
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo guardar.');
    expect(screen.getByRole('heading', { level: 2, name: 'Título 1' })).toBeInTheDocument();
    expect(screen.queryByText('¡Una nueva semillita ha sido sembrada!')).toBeNull();
  });

  it('permite reiniciar el curso con confirmación', async () => {
    storage.set('seed.ageGroup', 'semillitas');
    const { calls } = mockApi({ progress: [{ courseId: 1, completedSlides: [1, 2], completed: false }] });
    renderCourse();
    await screen.findByRole('heading', { level: 2, name: 'Título 3' });
    await userEvent.click(screen.getByRole('button', { name: 'Reiniciar este curso' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sí, reiniciar' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Título 1' })).toBeInTheDocument();
    expect(calls.some((c) => c.method === 'PATCH' && c.body.action === 'reset')).toBe(true);
  });
});

describe('privacidad', () => {
  it('explica el almacenamiento en el navegador y elimina el progreso', async () => {
    const { calls } = mockApi({ progress: [{ courseId: 1, completedSlides: [1], completed: false }] });
    render(
      <MemoryRouter initialEntries={['/privacidad']}>
        <AgeProvider>
          <App />
        </AgeProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText(/no se sincroniza entre dispositivos/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar mi progreso' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }));
    await waitFor(() => expect(screen.getByText(/eliminamos tu progreso/)).toBeInTheDocument());
    expect(calls.some((c) => c.method === 'DELETE')).toBe(true);
    expect(storage.get('seed.sessionId')).toBeNull();
  });
});
