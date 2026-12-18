import { customerChatActions } from './customer-chat';

describe('customer chat actions', () => {
  it.each(['', '   ', '55', 'not-a-phone'])(
    'omits chat for missing or invalid phone %j',
    (phone) => {
      const openChat = jest.fn();
      expect(customerChatActions(phone, openChat)).toEqual([]);
      expect(openChat).not.toHaveBeenCalled();
    },
  );

  it('opens a supplied national phone without adding a country code twice', () => {
    const openChat = jest.fn();
    const actions = customerChatActions('(11) 99999-0000', openChat);
    expect(actions.map((action) => action.label)).toEqual(['Conversar com o cliente']);
    actions[0]?.onPress();
    expect(openChat).toHaveBeenCalledWith('11999990000');
  });
});
