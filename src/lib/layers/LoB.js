import PolylineLayer from 'osh-js/source/core/ui/layer/PolylineLayer.js';
import { isDefined } from 'osh-js/source/core/utils/Utils.js';

/**
 * Line of Bearing (LoB) Layer
 *
 * Computes and displays a polyline from an origin point along a bearing
 * for a given distance (length in meters).
 *
 * @extends PolylineLayer
 */
class LoBLayer extends PolylineLayer {
    constructor(properties) {
        super(properties);
        this.type = 'lob';
    }

    init(properties = this.properties) {
        super.init(properties);

        const props = this.getCurrentProps();
        props.length = isDefined(properties.length) ? properties.length : 10000; // default 10km

        // Icon / label properties for the origin marker
        if (isDefined(properties.icon)) props.icon = properties.icon;
        if (isDefined(properties.iconName)) props.iconName = properties.iconName;
        if (isDefined(properties.iconSize)) props.iconSize = properties.iconSize;
        if (isDefined(properties.label)) props.label = properties.label;
        if (isDefined(properties.labelOffset)) props.labelOffset = properties.labelOffset;

        if (isDefined(properties.getOrigin)) {
            let fn = async (rec, timestamp, options) => {
                const origin = await this.getFunc('getOrigin')(rec, timestamp, options);
                if (origin) {
                    this.updateProperty('origin', origin);
                    this._recomputeLine();
                }
            };
            this.addFn(this.getDataSourcesIdsByProperty('getOrigin'), fn);
        }

        if (isDefined(properties.getBearing)) {
            let fn = async (rec, timestamp, options) => {
                const bearing = await this.getFunc('getBearing')(rec, timestamp, options);
                if (bearing !== null && bearing !== undefined) {
                    this.updateProperty('bearing', bearing);
                    this._recomputeLine();
                }
            };
            this.addFn(this.getDataSourcesIdsByProperty('getBearing'), fn);
        }
    }

    /**
     * Recompute the polyline from origin + bearing + length
     */
    _recomputeLine() {
        const currentProps = this.getCurrentProps();
        const origin = currentProps.origin;
        const bearing = currentProps.bearing;
        const length = currentProps.length;

        if (!origin || bearing === undefined || bearing === null) return;

        const endPoint = this._computeDestination(origin.y, origin.x, bearing, length);

        currentProps.locations = [
            { x: origin.x, y: origin.y, z: origin.z || 0 },
            { x: endPoint.lon, y: endPoint.lat, z: origin.z || 0 },
        ];
        // Also store origin as the marker location
        currentProps.location = origin;
    }

    /**
     * Given a start lat/lon, bearing (degrees), and distance (meters),
     * compute the destination lat/lon using the Haversine formula.
     */
    _computeDestination(lat, lon, bearingDeg, distMeters) {
        const R = 6371000; // Earth radius in meters
        const toRad = (d) => (d * Math.PI) / 180;
        const toDeg = (r) => (r * 180) / Math.PI;

        const lat1 = toRad(lat);
        const lon1 = toRad(lon);
        const brng = toRad(bearingDeg);
        const d = distMeters / R;

        const lat2 = Math.asin(
            Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brng)
        );
        const lon2 =
            lon1 +
            Math.atan2(
                Math.sin(brng) * Math.sin(d) * Math.cos(lat1),
                Math.cos(d) - Math.sin(lat1) * Math.sin(lat2)
            );

        return { lat: toDeg(lat2), lon: toDeg(lon2) };
    }
}

export default LoBLayer;
