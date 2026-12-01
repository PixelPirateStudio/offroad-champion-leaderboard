/**
 * OTPInput component tests.
 * Run with: npx jest src/components/twoFA/__tests__/OTPInput.test.tsx
 * (requires @testing-library/react + jest-environment-jsdom setup)
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OTPInput from '../OTPInput';

describe('OTPInput', () => {
  it('renders 6 input boxes', () => {
    render(<OTPInput value="" onChange={() => {}} />);
    const inputs = screen.getAllByRole('textbox');
    expect(inputs).toHaveLength(6);
  });

  it('calls onChange with concatenated value when digits are entered', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const { rerender } = render(<OTPInput value="" onChange={onChange} />);

    const inputs = screen.getAllByRole('textbox');
    await user.click(inputs[0]);
    await user.keyboard('1');
    expect(onChange).toHaveBeenCalledWith('1');

    // Simulate controlled update
    rerender(<OTPInput value="1" onChange={onChange} />);
    await user.keyboard('2');
    expect(onChange).toHaveBeenLastCalledWith('12');
  });

  it('fills all boxes and calls onChange with 6-char string on paste', () => {
    const onChange = jest.fn();
    render(<OTPInput value="" onChange={onChange} />);

    const inputs = screen.getAllByRole('textbox');
    fireEvent.paste(inputs[0], {
      clipboardData: { getData: () => '123456' },
    });
    expect(onChange).toHaveBeenCalledWith('123456');
  });

  it('clears the current digit and calls onChange on Backspace', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<OTPInput value="12" onChange={onChange} />);

    const inputs = screen.getAllByRole('textbox');
    await user.click(inputs[1]); // focus second box (has '2')
    await user.keyboard('{Backspace}');
    expect(onChange).toHaveBeenCalledWith('1');
  });

  it('disables all inputs when disabled prop is true', () => {
    render(<OTPInput value="" onChange={() => {}} disabled />);
    const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
    inputs.forEach((input) => expect(input.disabled).toBe(true));
  });

  it('ignores non-numeric paste', () => {
    const onChange = jest.fn();
    render(<OTPInput value="" onChange={onChange} />);

    const inputs = screen.getAllByRole('textbox');
    fireEvent.paste(inputs[0], {
      clipboardData: { getData: () => 'abcdef' },
    });
    // No digits in the pasted string → handlePaste returns early, no state change
    expect(onChange).not.toHaveBeenCalled();
  });
});
