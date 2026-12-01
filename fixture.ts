import './bitcoin-connect/src/components/bc-start';
import './bitcoin-connect/src/components/internal/bci-connecting';
import store from './bitcoin-connect/src/state/store';

const connecting = new URLSearchParams(window.location.search).has('connecting');
store.setState({
  connected: !connecting,
  connecting,
  modalOpen: true,
  connectorName: connecting ? undefined : 'Demo',
});
const component = document.createElement(connecting ? 'bci-connecting' : 'bc-start');
document.querySelector('main')!.appendChild(component);
Object.assign(window, {fixtureStore: store});
