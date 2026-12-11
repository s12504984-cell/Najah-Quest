import { Component } from 'react';
import { Link } from 'react-router';
import { PAGE_IDS, pageUrl } from './routes.js';

export class RouteBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section
        className="m-4 rounded-xl border border-line bg-panel p-6"
        role="alert"
      >
        <h1 className="text-2xl font-bold">تعذّر عرض الصفحة</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            className="btn-primary"
            type="button"
            onClick={() => this.setState({ failed: false })}
          >
            إعادة المحاولة
          </button>
          <Link className="btn-secondary" to={pageUrl(PAGE_IDS.PAGE_HOME)}>
            العودة للرئيسية
          </Link>
        </div>
      </section>
    );
  }
}
