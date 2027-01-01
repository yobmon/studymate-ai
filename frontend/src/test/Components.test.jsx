import { useEffect, useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Modal from '../components/Modal';
import ExamTimer from '../components/ExamTimer';
import { ToastProvider, useToast } from '../context/ToastContext';

describe('StudyMate UI Components', () => {
  it('closes Modal on Escape key and backdrop click', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} title="Test Dialog">
        <p>Dialog body</p>
      </Modal>
    );

    expect(screen.getByRole('dialog', { name: 'Test Dialog' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.mouseDown(screen.getByRole('dialog'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('does not render Modal when closed', () => {
    render(
      <Modal open={false} onClose={vi.fn()} title="Hidden Dialog">
        <p>Hidden</p>
      </Modal>
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders ExamTimer countdown formatted as MM:SS', () => {
    render(<ExamTimer durationMinutes={15} onExpire={vi.fn()} />);
    expect(screen.getByText('15:00')).toBeInTheDocument();
  });

  it('provides a stable toast object reference across re-renders', () => {
    const effectRuns = vi.fn();

    function Consumer() {
      const toast = useToast();
      const [count, setCount] = useState(0);

      useEffect(() => {
        effectRuns();
      }, [toast]);

      return (
        <div>
          <button onClick={() => toast.info('Hello')}>Notify</button>
          <button onClick={() => setCount((c) => c + 1)}>Count {count}</button>
        </div>
      );
    }

    render(
      <ToastProvider>
        <Consumer />
      </ToastProvider>
    );

    expect(effectRuns).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
    fireEvent.click(screen.getByRole('button', { name: /Count 0/i }));
    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(effectRuns).toHaveBeenCalledTimes(1);
  });
});
