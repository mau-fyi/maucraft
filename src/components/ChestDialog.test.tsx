import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WORLDS_BY_ID } from '../config/worlds';
import { getWorldCatalog } from '../data/catalogs';
import * as exporter from '../lib/mrpackExporter';
import { ChestDialog } from './ChestDialog';

describe('ChestDialog (Unified Chest Tree & Hover Tooltip)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders a single chest-colored tree with no tabs, floating hover tooltips, prerequisite gating, conflict swapping, cautions, reset, and .mrpack export', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const downloadSpy = vi
      .spyOn(exporter, 'triggerMrpackDownload')
      .mockImplementation(() => undefined);
    const gaiaCatalog = getWorldCatalog('gaia');

    render(<ChestDialog world={WORLDS_BY_ID.gaia} catalog={gaiaCatalog} onClose={onClose} />);

    const dialog = screen.getByTestId('station-dialog-loot-chest');
    expect(dialog.className).toContain('mc-chest-panel');
    expect(dialog).toHaveTextContent('Gaia Loot Chest');
    expect(dialog).toHaveTextContent('MauCraft - Gaia');

    // Unified tree with zero tabs; all categories are tree nodes
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.getByTestId('tree-category-required')).toBeInTheDocument();
    expect(screen.getByTestId('tree-category-visuals')).toBeInTheDocument();
    expect(screen.getByTestId('tree-category-audio')).toBeInTheDocument();
    expect(screen.getByTestId('tree-category-utility')).toBeInTheDocument();
    expect(screen.getByTestId('tree-category-vr')).toBeInTheDocument();

    // No permanent bottom tooltip when nothing is hovered
    expect(screen.queryByTestId('chest-item-tooltip')).not.toBeInTheDocument();

    // Required baseline node starts active and locked
    const sodiumNode = screen.getByTestId('chest-slot-sodium');
    expect(sodiumNode).toHaveAttribute('data-selected', 'true');
    expect(sodiumNode).toHaveAttribute('aria-disabled', 'true');

    // Hovering a dependent add-on pops up the Minecraft hover tooltip noting required dependencies
    const complementary = screen.getByTestId('chest-slot-complementary-shaders');
    expect(complementary).toHaveAttribute('data-has-unmet-requires', 'true');
    expect(complementary).not.toHaveAttribute('aria-disabled');
    await user.hover(complementary);
    expect(screen.getByTestId('chest-item-tooltip')).toHaveTextContent('Complementary Shaders');
    expect(screen.getByTestId('chest-item-tooltip')).toHaveTextContent(
      'Also enables: Iris Shaders',
    );

    // Unhovering dismisses the floating tooltip
    await user.unhover(complementary);
    expect(screen.queryByTestId('chest-item-tooltip')).not.toBeInTheDocument();

    // Clicking Complementary Shaders directly auto-enables both Iris Shaders and Complementary Shaders
    await user.click(complementary);
    expect(screen.getByTestId('chest-slot-iris-shaders')).toHaveAttribute('data-selected', 'true');
    expect(complementary).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('chest-resolution-banner')).toHaveTextContent(
      'Enabled Complementary Shaders and required Iris Shaders.',
    );

    // Selecting Particular Reforge while Particle Rain is active surfaces non-blocking advisory
    await user.click(screen.getByTestId('chest-slot-particular-reforge'));
    expect(screen.getByTestId('chest-cautions-banner')).toHaveTextContent('Rain Ripple Overlap');

    // Exclusive "Choose One" group directly visible on the tree: Atmosfera swaps out AmbientSounds
    expect(screen.getByTestId('exclusive-group-ambient-soundscape')).toHaveTextContent(
      'Choose One',
    );
    await user.click(screen.getByTestId('chest-slot-atmosphere'));
    expect(screen.getByTestId('chest-slot-atmosphere')).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('chest-slot-ambient-sounds')).toHaveAttribute(
      'data-selected',
      'false',
    );
    expect(screen.getByTestId('chest-resolution-banner')).toHaveTextContent(
      'Switched to Atmosfera',
    );

    // VR category is named "VR" with no extra "Auto-includes Vivecraft" banner, and node labels are never truncated
    expect(screen.getByTestId('category-node-vr')).toHaveTextContent(/^▾VR0\/10$/);
    expect(dialog).not.toHaveTextContent('Auto-includes Vivecraft');
    expect(screen.getByTestId('chest-slot-vivecraft-vr').innerHTML).not.toContain('truncate');

    // Vocal Villagers is optional (unlocked) and can be toggled off
    const vocalVillagers = screen.getByTestId('chest-slot-vocal-villagers');
    expect(vocalVillagers).toHaveAttribute('data-selected', 'true');
    expect(vocalVillagers).not.toHaveAttribute('aria-disabled');
    await user.click(vocalVillagers);
    expect(vocalVillagers).toHaveAttribute('data-selected', 'false');

    // Selecting Controlify then checking the VR category swaps Controlify off and enables VR (including ImmersiveMC)
    await user.click(screen.getByTestId('chest-slot-controlify'));
    await user.click(screen.getByTestId('category-checkbox-vr'));
    expect(screen.getByTestId('chest-slot-vivecraft-vr')).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('chest-slot-immersive-mc')).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('chest-slot-fresh-flowers-vr')).toHaveAttribute(
      'data-selected',
      'true',
    );
    expect(screen.getByTestId('chest-slot-controlify')).toHaveAttribute('data-selected', 'false');
    expect(screen.getByTestId('chest-resolution-banner')).toHaveTextContent('Controlify');

    // Direct click on Controlify swaps VR + its dependents back off
    await user.click(screen.getByTestId('chest-slot-controlify'));
    expect(screen.getByTestId('chest-slot-controlify')).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('chest-resolution-banner')).toHaveTextContent('Vivecraft VR Mode');
    expect(screen.getByTestId('chest-resolution-banner')).toHaveTextContent('VR Swing Sprint');

    // Category node can collapse and re-expand its children
    await user.click(screen.getByTestId('category-node-audio'));
    expect(screen.queryByTestId('chest-slot-atmosphere')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('category-node-audio'));
    expect(screen.getByTestId('chest-slot-atmosphere')).toBeInTheDocument();

    // Export .mrpack triggers archive generation and download
    await user.click(screen.getByTestId('chest-export-button'));
    expect(downloadSpy).toHaveBeenCalledTimes(1);
    const exportedPack = downloadSpy.mock.calls[0]![0];
    expect(exportedPack.filename).toBe('maucraft-gaia-1.0.0.mrpack');
    expect(screen.getByTestId('chest-export-banner')).toHaveTextContent(
      'Exported maucraft-gaia-1.0.0.mrpack',
    );

    // Min and Max presets select required-only and maximum compatible loadouts
    await user.click(screen.getByTestId('chest-min-button'));
    expect(screen.getByTestId('chest-selection-summary')).toHaveTextContent('7 / 51 selected');
    expect(screen.getByTestId('chest-slot-seamless-sleep')).toHaveAttribute(
      'data-selected',
      'true',
    );
    expect(screen.getByTestId('chest-slot-mod-menu')).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('chest-slot-stormies-spiders')).toHaveAttribute(
      'data-selected',
      'true',
    );
    expect(screen.getByTestId('chest-slot-controlify')).toHaveAttribute('data-selected', 'false');

    await user.click(screen.getByTestId('chest-max-button'));
    expect(screen.getByTestId('chest-selection-summary')).toHaveTextContent('49 / 51 selected');
    expect(screen.getByTestId('chest-slot-vivecraft-vr')).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('chest-slot-complementary-shaders')).toHaveAttribute(
      'data-selected',
      'true',
    );

    // Defaults button restores default selection and clears advisories
    await user.click(screen.getByTestId('chest-reset-button'));
    expect(screen.queryByTestId('chest-cautions-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('chest-slot-controlify')).toHaveAttribute('data-selected', 'false');

    // Escape closes dialog
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
