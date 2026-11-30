import './PageBanner.css';

const PageBanner = (props) => {
  let style = {
    background: `url(${props.imageUrl})`,
    color: props.titleColour,
  };

  if (props.backgroundColor) {
    style = {
      background: props.backgroundColor,
      color: props.titleColour,
    };
  }

  let className = 'page-banner-mobile-center';

  if (props.bannerMobilePosition === 'right') {
    className = 'page-banner-mobile-right';
  }

  return (
    <div className={`page-banner ${className}`} style={style}>
      <div className="row">
        <div className="col align-self-center">
          <h1>{props.title}</h1>
        </div>
      </div>
    </div>
  );
};

export default PageBanner;
