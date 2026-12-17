// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import type { Command } from '../../src/react/command-registry.js';
import { useCommandShortcuts } from '../../src/react/command-shortcuts.js';

function Harness({ commands, enabled }: { commands: Command[]; enabled?: boolean }) {
    useCommandShortcuts(commands, enabled);

    return (
        <div>
            <input aria-label="field" />
            <textarea aria-label="area" />
            <select aria-label="pick" />
            <div contentEditable aria-label="rich" />
            <button>btn</button>
        </div>
    );
}

function setup() {
    const pages = vi.fn();
    const create = vi.fn();
    const commands: Command[] = [
        { id: 'nav.pages', title: 'Strony', shortcut: 'g p', run: pages },
        { id: 'create', title: 'Nowa strona', shortcut: 'n', run: create },
        { id: 'hint', title: 'Bez akcji', shortcut: 'x' },
    ];
    const view = render(<Harness commands={commands} />);
    const press = (key: string, target: Element = document.body, init: KeyboardEventInit = {}) =>
        fireEvent.keyDown(target, { key, ...init });

    return { pages, create, view, press };
}

describe('useCommandShortcuts', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('runs a single-key shortcut', () => {
        const { create, press } = setup();
        press('n');
        expect(create).toHaveBeenCalledTimes(1);
    });

    it('stays quiet while a dialog is open', () => {
        const { create, press } = setup();
        const dialog = document.createElement('div');
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');
        document.body.appendChild(dialog);
        press('n');
        expect(create).not.toHaveBeenCalled();
        dialog.remove();
        press('n');
        expect(create).toHaveBeenCalledTimes(1);
    });

    it('runs a two-key sequence', () => {
        const { pages, create, press } = setup();
        press('g');
        expect(pages).not.toHaveBeenCalled();
        press('p');
        expect(pages).toHaveBeenCalledTimes(1);
        expect(create).not.toHaveBeenCalled();
    });

    it('drops an unfinished sequence after a pause', () => {
        vi.useFakeTimers();
        const { pages, press } = setup();
        press('g');
        vi.advanceTimersByTime(1500);
        press('p');
        expect(pages).not.toHaveBeenCalled();
    });

    it('starts over when the second key does not continue the sequence', () => {
        const { create, press } = setup();
        press('g');
        press('n');
        expect(create).toHaveBeenCalledTimes(1);
    });

    it.each(['field', 'area', 'pick', 'rich'])('is ignored while focus is in %s', (label) => {
        const { create, pages, view, press } = setup();
        const target = view.getByLabelText(label);
        press('n', target);
        press('g', target);
        press('p', target);
        expect(create).not.toHaveBeenCalled();
        expect(pages).not.toHaveBeenCalled();
    });

    it.each(['ctrlKey', 'metaKey', 'altKey'])('is ignored with %s held', (modifier) => {
        const { create, press } = setup();
        press('n', document.body, { [modifier]: true });
        expect(create).not.toHaveBeenCalled();
    });

    it('runs from a focused button', () => {
        const { create, view, press } = setup();
        press('n', view.getByText('btn'));
        expect(create).toHaveBeenCalledTimes(1);
    });

    it('does nothing when switched off', () => {
        const create = vi.fn();
        render(
            <Harness
                commands={[{ id: 'create', title: 'Nowa', shortcut: 'n', run: create }]}
                enabled={false}
            />,
        );
        fireEvent.keyDown(document.body, { key: 'n' });
        expect(create).not.toHaveBeenCalled();
    });
});
